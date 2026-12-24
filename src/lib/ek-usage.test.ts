import { describe, expect, it } from "vitest";
import { ekUsage, ekUsageSummary } from "./ek-usage";
import { ekMayWriteReceiptName, ekReceiptDetails } from "./ek-billing";

const row = { jobs: 0, sent_jobs: 0, approved_jobs: 0, subscription_status: "none", stripe_env: null };

describe("Entreprenadkoll customer stages", () => {
  it("counts an account as an active customer once it has used the tool, not when it signs up", () => {
    expect(ekUsage(row).active).toBe(false);
    expect(ekUsage({ ...row, jobs: 1 })).toMatchObject({ active: true, sent: false, approved: false });
    expect(ekUsage({ ...row, jobs: 2, sent_jobs: 1, approved_jobs: 1 })).toMatchObject({ active: true, sent: true, approved: true });
  });
  it("counts paying only after the free month and never for test payments", () => {
    expect(ekUsage({ ...row, subscription_status: "trialing", stripe_env: "live" }).paying).toBe(false);
    expect(ekUsage({ ...row, subscription_status: "active", stripe_env: "sandbox" }).paying).toBe(false);
    expect(ekUsage({ ...row, subscription_status: "active", stripe_env: "live" }).paying).toBe(true);
  });
  it("sums each stage separately", () => {
    const rows = [row, { ...row, jobs: 1 }, { ...row, jobs: 3, sent_jobs: 2, approved_jobs: 1, subscription_status: "active", stripe_env: "live" }].map(r => ({ usage: ekUsage(r) }));
    expect(ekUsageSummary(rows)).toEqual({ accounts: 3, active: 2, sent: 1, approved: 1, paying: 1 });
  });
});

describe("Firm details on our receipts", () => {
  it("uses the firm's name, company number and address", () => {
    expect(ekReceiptDetails({ firm_name: " Bergs Bygg AB ", firm_org_nr: "556123-4567", firm_address: "Verkstadsgatan 4, 131 40 Nacka" }))
      .toEqual({ name: "Bergs Bygg AB", orgNr: "556123-4567", address: { line1: "Verkstadsgatan 4", postal_code: "131 40", city: "Nacka", country: "SE" } });
  });
  it("leaves the receipt alone without a firm name and copes with missing parts", () => {
    expect(ekReceiptDetails({ firm_name: "", firm_org_nr: "556123-4567" })).toBeNull();
    expect(ekReceiptDetails({ firm_name: "Erik Berg", firm_org_nr: null, firm_address: "Verkstadsgatan 4" })).toEqual({ name: "Erik Berg", orgNr: "", address: { line1: "Verkstadsgatan 4", country: "SE" } });
    expect(ekReceiptDetails({ firm_name: "Erik Berg" })?.address).toBeNull();
  });
  it("never replaces a name another service put on a shared payment customer", () => {
    expect(ekMayWriteReceiptName({ name: null, metadata: {} })).toBe(true);
    expect(ekMayWriteReceiptName({ name: "Bergs Bygg AB", metadata: { ekFirm: "1" } })).toBe(true);
    expect(ekMayWriteReceiptName({ name: "Annat Bolag AB", metadata: { userId: "x" } })).toBe(false);
  });
});
