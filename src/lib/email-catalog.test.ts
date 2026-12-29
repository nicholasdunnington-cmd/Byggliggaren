import { describe, expect, it } from "vitest";
import { MAIL_CATALOG, MAIL_CATALOG_EXCLUDED, MAIL_GROUPS, mailCatalogFor, outreachPreview } from "./email-catalog";
import { TEMPLATES } from "./email-templates/registry";
import { FOLLOWUP_SOURCE_KEYS } from "./lead-followups";

describe("förteckningen över utgående mejl", () => {
  it("tar upp varje registrerad mall utom Pizzaregistrets", () => {
    const listed = MAIL_CATALOG.flatMap((m) => (m.preview.kind === "template" ? [m.preview.name] : []));
    expect([...listed, ...MAIL_CATALOG_EXCLUDED].sort()).toEqual(Object.keys(TEMPLATES).sort());
  });
  it("har första mejl och uppföljning för varje leadslista", () => {
    for (const source of FOLLOWUP_SOURCE_KEYS) {
      const steps = MAIL_CATALOG.flatMap((m) => (m.preview.kind === "outreach" && m.preview.source === source ? [m.preview.step] : []));
      expect(steps).toContain("first");
      expect(steps).toContain("followup");
    }
  });
  it("kan visa varje utskicksmejl med ämnesrad och text", () => {
    for (const m of MAIL_CATALOG) {
      if (m.preview.kind !== "outreach") continue;
      const mail = outreachPreview(m.preview);
      expect(mail.subject.length, m.id).toBeGreaterThan(3);
      expect(mail.body.length, m.id).toBeGreaterThan(50);
    }
  });
  it("visar mejl A och B för hantverkarna som olika mejl", () => {
    const [a, b] = (["A", "B"] as const).map((variant) => outreachPreview({ kind: "outreach", source: "hantverkare", step: "first", variant }));
    expect(a?.subject).toBe("Slipp bråk om vad ni kom överens om");
    expect(b?.subject).not.toBe(a?.subject);
  });
  it("visar aldrig Pizzaregistret och ger varje sajt sina egna mejl", () => {
    expect(MAIL_CATALOG.some((m) => /pizza/i.test(`${m.id} ${m.label}`))).toBe(false);
    expect(mailCatalogFor("entreprenadkoll").map((m) => m.id)).toContain("tpl-ek-customer-quote");
    expect(mailCatalogFor("entreprenadkoll").map((m) => m.id)).not.toContain("tpl-project-receipt");
    expect(new Set(MAIL_CATALOG.map((m) => m.id)).size).toBe(MAIL_CATALOG.length);
    for (const m of MAIL_CATALOG) expect(MAIL_GROUPS.some((g) => g.id === m.group)).toBe(true);
  });
});
