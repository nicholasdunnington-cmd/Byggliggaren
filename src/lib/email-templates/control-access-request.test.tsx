import { describe, expect, it } from "vitest";
import { render } from "@react-email/components";
import { template } from "./control-access-request";

describe("control visit email", () => {
  it("has a Swedish subject and carries the unlock link but nothing from the ledger", async () => {
    const data = { projectName: "Kv. Eken", projectAddress: "Storgatan 4", requestedAt: "6 december kl. 10:15", approveUrl: "https://byggliggaren.com/k/abc?c=def", hours: 2 };
    expect(template.subject(data)).toBe("Kontrollbesök – lås upp personalliggaren för Kv. Eken");
    const html = await render(<template.component {...data} />, { plainText: true });
    expect(html).toContain("https://byggliggaren.com/k/abc?c=def");
    expect(html).toContain("2 timmar");
    expect(html).not.toMatch(/\d{6,8}-\d{4}/);
  });
});
