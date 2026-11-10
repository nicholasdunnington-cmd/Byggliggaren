import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { filterReceiptsByCustomer, listReceiptCustomers, sumReceipts } from "./receipt-customer-filter";

const rows = [
  { id: "1", user_id: "a", owner_email: "anna@bygg.se", huvudentreprenor: "Anna Bygg AB", amount: 49900, currency: "sek", created_at: "2026-11-09" },
  { id: "2", user_id: "b", owner_email: "bo@el.se", huvudentreprenor: "Bo El AB", amount: 49900, currency: "sek", created_at: "2026-11-08" },
  { id: "3", user_id: "a", owner_email: "anna@bygg.se", huvudentreprenor: "Anna Bygg AB", amount: 29900, currency: "sek", created_at: "2026-10-01" },
];

describe("receipt customer filter", () => {
  it("shows only the chosen customer's payments", () => {
    const anna = listReceiptCustomers(rows).find((c) => c.email === "anna@bygg.se")!;
    assert.equal(anna.count, 2);
    assert.deepEqual(filterReceiptsByCustomer(rows, anna.key).map((r) => r.id), ["1", "3"]);
  });

  it("shows all payments when no customer is chosen", () => {
    assert.equal(filterReceiptsByCustomer(rows, null).length, 3);
  });

  it("totals the filtered customer's payments", () => {
    const anna = listReceiptCustomers(rows).find((c) => c.email === "anna@bygg.se")!;
    assert.deepEqual(sumReceipts(filterReceiptsByCustomer(rows, anna.key)), { sek: 79800 });
  });
});
