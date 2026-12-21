import { describe, expect, it } from "vitest";
import { accountDeleteConfirmed, accountDeletionBlock, accountDeletionPlan, ekSubscriptionToCancel } from "./account-deletion";

describe("radera eget konto", () => {
  it("stoppar konton som äger projekt, så att stämplingar aldrig raderas", () => {
    expect(accountDeletionBlock({ ownedProjects: 1, isAdmin: false })).toBe("owns_projects");
    expect(accountDeletionBlock({ ownedProjects: 3, isAdmin: true })).toBe("owns_projects");
  });

  it("tillåter konton utan egna projekt", () => {
    expect(accountDeletionBlock({ ownedProjects: 0, isAdmin: false })).toBeNull();
  });

  it("stoppar tjänstens administratörskonton", () => {
    expect(accountDeletionBlock({ ownedProjects: 0, isAdmin: true })).toBe("admin");
  });

  it("kräver ordet RADERA som bekräftelse", () => {
    expect(accountDeleteConfirmed("RADERA")).toBe(true);
    expect(accountDeleteConfirmed(" radera ")).toBe(true);
    expect(accountDeleteConfirmed("")).toBe(false);
    expect(accountDeleteConfirmed("RADERA KONTO")).toBe(false);
  });

  it("avslutar aktivt Entreprenadkoll-abonnemang men hoppar över avslutade och obetalda", () => {
    expect(ekSubscriptionToCancel({ stripe_subscription_id: "sub_1", stripe_env: "live", subscription_status: "active" })).toEqual({ id: "sub_1", environment: "live" });
    expect(ekSubscriptionToCancel({ stripe_subscription_id: "sub_2", stripe_env: "sandbox", subscription_status: "trialing" })).toEqual({ id: "sub_2", environment: "sandbox" });
    expect(ekSubscriptionToCancel({ stripe_subscription_id: "sub_3", stripe_env: "live", subscription_status: "canceled" })).toBeNull();
    expect(ekSubscriptionToCancel({ stripe_subscription_id: null, stripe_env: null, subscription_status: "none" })).toBeNull();
  });

  it("blockerar aldrig Entreprenadkoll på grund av projekt i andra tjänster, men behåller inloggningen om andra projekt finns", () => {
    expect(accountDeletionPlan({ ownedProjects: 2, isAdmin: false, scope: "entreprenadkoll" })).toEqual({
      block: null,
      deleteAuthUser: false,
    });
    expect(accountDeletionPlan({ ownedProjects: 0, isAdmin: false, scope: "entreprenadkoll" })).toEqual({
      block: null,
      deleteAuthUser: true,
    });
    expect(accountDeletionPlan({ ownedProjects: 0, isAdmin: true, scope: "entreprenadkoll" })).toEqual({
      block: null,
      deleteAuthUser: false,
    });
    expect(accountDeletionPlan({ ownedProjects: 1, isAdmin: false, scope: "all" })).toEqual({
      block: "owns_projects",
      deleteAuthUser: false,
    });
  });
});
