import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ job: null as any, suppressed: false, suppressionError: false, claimError: false, sender: null as any, claims: [] as any[], updates: [] as any[], send: vi.fn(), close: vi.fn(), claimed: new Set<string>() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: (table: string) => {
  const q: any = { select: () => q, eq: () => q, maybeSingle: async () => table === "ek_jobs" ? { data: state.job, error: null } : { data: state.suppressed ? { id: "suppressed" } : null, error: state.suppressionError ? {} : null },
    insert: async (row: any) => { state.claims.push(row); if (state.claimError || state.claimed.has(row.id)) return { error: {} }; state.claimed.add(row.id); return { error: null }; },
    update: (row: any) => { state.updates.push(row); return q; }, then: (resolve: any) => resolve({ error: null }) };
  return q;
} } }));
vi.mock("./outreach.server", () => ({ senderConfig: () => state.sender }));
vi.mock("./smtp.server", () => ({ openSmtp: async () => ({ send: state.send, close: state.close }) }));
import { sendEkCustomerQuote } from "./ek-customer-quote.server";

const now = new Date("2026-12-24T08:30:00Z");
beforeEach(() => {
  state.job = { id: "12345678-1234-1234-1234-123456789012", token: "a".repeat(32), status: "godkant", approved_at: "2026-12-24T08:29:00Z", customer_email: " Anna@example.com ", customer_name: "Anna", firm_name: "Bergs Bygg", address: "Storgatan 1" };
  state.sender = { user: "info@entreprenadkoll.eu", pass: "test" };
  state.suppressed = state.suppressionError = state.claimError = false;
  state.claims = []; state.updates = []; state.claimed.clear(); state.send.mockReset().mockResolvedValue(undefined); state.close.mockReset().mockResolvedValue(undefined);
});
describe("kundens offertbekräftelse", () => {
  it("går efter godkännande till sparad kundadress från Entreprenadkoll.eu med offertlänken", async () => {
    expect(await sendEkCustomerQuote("a".repeat(32), now)).toBe(true);
    expect(state.send).toHaveBeenCalledWith("info@entreprenadkoll.eu", "anna@example.com", expect.stringContaining("From: \"Entreprenadkoll\" <info@entreprenadkoll.eu>"));
    const raw = state.send.mock.calls[0]?.[2] as string;
    const part = raw.split("Content-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n")[1]?.split("\r\n--")[0] ?? "";
    const text = Buffer.from(part.replace(/\r\n/g, ""), "base64").toString("utf8");
    expect(text).toContain(`https://entreprenadkoll.eu/a/${"a".repeat(32)}`);
    expect(text).toContain("Bergs Bygg");
    expect(text).not.toContain("/jobb/");
    expect(state.updates).toContainEqual({ status: "sent" });
    expect(state.close).toHaveBeenCalled();
  });
  it("skickar bara en gång vid samtidiga anrop", async () => {
    await Promise.all([sendEkCustomerQuote("a".repeat(32), now), sendEkCustomerQuote("a".repeat(32), now)]);
    expect(state.send).toHaveBeenCalledTimes(1);
  });
  it.each(["utkast", "skickat"])("skickar inte före godkännande (%s)", async (status) => {
    state.job.status = status;
    expect(await sendEkCustomerQuote("a".repeat(32), now)).toBe(false);
    expect(state.send).not.toHaveBeenCalled();
  });
  it("skickar inte om kundens e-post saknas", async () => {
    state.job.customer_email = "";
    expect(await sendEkCustomerQuote("a".repeat(32), now)).toBe(false);
    expect(state.claims).toHaveLength(0);
  });
  it("skickar inte för gammal offert eller ett tillägg", async () => {
    state.job.approved_at = "2026-12-20T08:29:00Z";
    expect(await sendEkCustomerQuote("a".repeat(32), now)).toBe(false);
    state.job = null;
    expect(await sendEkCustomerQuote("b".repeat(32), now)).toBe(false);
    expect(state.send).not.toHaveBeenCalled();
  });
  it.each(["saknas", "annat varumärke"])("lånar inte avsändare när kontot %s", async (kind) => {
    state.sender = kind === "saknas" ? null : { user: "info@byggliggaren.com" };
    expect(await sendEkCustomerQuote("a".repeat(32), now)).toBe(false);
    expect(state.send).not.toHaveBeenCalled();
  });
  it("respekterar stoppad adress och läsfel i spärrlistan", async () => {
    state.suppressed = true;
    expect(await sendEkCustomerQuote("a".repeat(32), now)).toBe(false);
    state.suppressed = false; state.suppressionError = true;
    expect(await sendEkCustomerQuote("a".repeat(32), now)).toBe(false);
    expect(state.send).not.toHaveBeenCalled();
  });
  it("bevarar godkännandet och undviker automatiska dubbletter vid osäker leverans", async () => {
    state.send.mockRejectedValueOnce(new Error("lost reply"));
    expect(await sendEkCustomerQuote("a".repeat(32), now)).toBe(false);
    expect(await sendEkCustomerQuote("a".repeat(32), now)).toBe(false);
    expect(state.send).toHaveBeenCalledTimes(1);
    expect(state.updates[0]?.status).toBe("failed");
    expect(state.job.status).toBe("godkant");
  });
});
