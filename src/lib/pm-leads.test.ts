import { describe, expect, it } from "vitest";
import { pmPartnerEmail } from "./pm-leads";
describe("pmPartnerEmail", () => {
  it("states Byggliggaren price and never claims Skatteverket approval", () => {
    const m = pmPartnerEmail({ name: "Anna Berg", role: "ka" });
    expect(m.body).toContain("299 kr/mån exkl. moms");
    expect(m.body).not.toMatch(/godkänd av Skatteverket/i);
    expect(m.body).not.toMatch(/ID06/);
    expect(m.body.startsWith("Hej Anna!")).toBe(true);
  });
});
