import { beforeEach, describe, expect, it, vi } from "vitest";
import { applyEkReferralRewards } from "./ek-referrals.server";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), retrieve: vi.fn(), update: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: mocks.rpc, from: mocks.from } }));
vi.mock("./stripe.server", () => ({ createStripeClient: () => ({ subscriptions: { retrieve: mocks.retrieve, update: mocks.update } }) }));

describe("automatic referral reward", () => {
  let account: Record<string, unknown>;
  let reward: { id: string; reward_until: string | null };
  let subscription: Record<string, any>;
  let writes: Array<{ table: string; patch: Record<string, unknown> }>;
  let applied: boolean;
  beforeEach(() => {
    vi.clearAllMocks();
    account = { stripe_subscription_id: "sub_own", stripe_env: "live", subscription_status: "active", trial_ends_at: "2026-12-01" };
    reward = { id: "reward-1", reward_until: null };
    subscription = { id: "sub_own", metadata: { product: "entreprenadkoll", userId: "sender" }, status: "active", cancel_at_period_end: false, items: { data: [{ current_period_end: Date.parse("2027-01-22T12:00:00Z") / 1000 }] } };
    writes = []; applied = false;
    mocks.rpc.mockResolvedValue({ data: true, error: null });
    mocks.retrieve.mockImplementation(async () => structuredClone(subscription));
    mocks.update.mockImplementation(async (_id, params) => { subscription["metadata"] = { ...subscription["metadata"], ...params.metadata }; subscription["trial_end"] = params.trial_end; });
    mocks.from.mockImplementation((table: string) => {
      let patch: Record<string, unknown> | null = null;
      const chain: Record<string, any> = {};
      for (const method of ["select", "eq", "not", "is", "order", "limit"]) chain[method] = () => chain;
      chain["update"] = (p: Record<string, unknown>) => { patch = p; return chain; };
      chain["single"] = async () => ({ data: account, error: null });
      chain["then"] = (resolve: (result: unknown) => void) => {
        if (patch) {
          writes.push({ table, patch });
          if (table === "ek_referrals" && patch["reward_until"]) reward.reward_until = String(patch["reward_until"]);
          if (table === "ek_referrals" && patch["reward_applied_at"]) applied = true;
          resolve({ data: null, error: null });
        } else resolve({ data: applied ? [] : [reward], error: null });
      };
      return chain;
    });
  });
  it("moves only the sender's EK subscription one month and marks the reward once", async () => {
    await applyEkReferralRewards("sender");
    await applyEkReferralRewards("sender");
    expect(mocks.update).toHaveBeenCalledTimes(1);
    expect(mocks.update).toHaveBeenCalledWith("sub_own", { trial_end: Date.parse("2027-02-22T12:00:00Z") / 1000, proration_behavior: "none", metadata: { ek_referral_reward: "reward-1" } }, { idempotencyKey: "ek-referral-reward-1" });
    expect(applied).toBe(true);
    expect(writes.some(w => w.table === "ek_accounts" && w.patch["current_period_end"] === "2027-02-22T12:00:00.000Z")).toBe(true);
  });
  it("recovers a lost Stripe response without moving the date twice", async () => {
    mocks.update.mockImplementationOnce(async (_id, params) => { subscription["metadata"]["ek_referral_reward"] = "reward-1"; subscription["trial_end"] = params.trial_end; throw new Error("response lost"); });
    await expect(applyEkReferralRewards("sender")).rejects.toThrow("response lost");
    expect(applied).toBe(false);
    await applyEkReferralRewards("sender");
    expect(mocks.update).toHaveBeenCalledTimes(1);
    expect(applied).toBe(true);
    expect(reward.reward_until).toBe("2027-02-22T12:00:00.000Z");
  });
  it("keeps a reward pending instead of restarting a cancelled subscription", async () => {
    subscription["cancel_at_period_end"] = true;
    await applyEkReferralRewards("sender");
    expect(mocks.update).not.toHaveBeenCalled(); expect(applied).toBe(false);
  });
  it("does not change another brand or another owner's subscription", async () => {
    subscription["metadata"]["product"] = "construction";
    await expect(applyEkReferralRewards("sender")).rejects.toThrow("does not belong");
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("extends an account with no subscription through the atomic trial operation", async () => {
    account["stripe_subscription_id"] = null;
    await applyEkReferralRewards("sender");
    expect(mocks.rpc).toHaveBeenCalledWith("ek_extend_referral_trial", { ref_id: "reward-1", uid: "sender", lease: expect.any(String) });
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("does no work when another reward operation holds the lease", async () => {
    mocks.rpc.mockResolvedValue({ data: false, error: null });
    await applyEkReferralRewards("sender");
    expect(mocks.from).not.toHaveBeenCalled(); expect(mocks.update).not.toHaveBeenCalled();
  });
});