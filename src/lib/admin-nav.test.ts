import { describe, expect, it } from "vitest";
import { ADMIN_LEAD_LISTS, ADMIN_SECTIONS, adminSectionFor, leadListsForSite, leadSiteForPath } from "./admin-nav";
import { FOLLOWUP_SOURCE_KEYS, LEAD_SOURCES } from "./lead-followups";

describe("superadminens meny", () => {
  it("har sju delar i överenskommen ordning", () => {
    expect(ADMIN_SECTIONS.map((s) => s.label)).toEqual([
      "Besökare", "Projekt & kunder", "Ekonomi", "Utskick & uppföljning", "Leads", "Popuper & notiser", "Koll & drift",
    ]);
  });
  it("visar inte Analytics, Konvertering, Marknadsföring eller SEO & AI-sök", () => {
    for (const path of ["/admin/business", "/admin/konvertering", "/admin/marknadsforing", "/admin/seo"]) {
      expect(adminSectionFor(path)).toBeNull();
    }
  });
  it("samlar varje leadslista med uppföljning under Leads, med rätt adress", () => {
    const covered = ADMIN_LEAD_LISTS.flatMap((l) => l.sources);
    expect([...covered].sort()).toEqual([...FOLLOWUP_SOURCE_KEYS].sort());
    for (const list of ADMIN_LEAD_LISTS) {
      for (const source of list.sources) expect(LEAD_SOURCES[source].path).toBe(list.path);
      expect(adminSectionFor(list.path)?.id).toBe("leads");
    }
  });
  it("filtrerar listorna per sajt", () => {
    expect(leadListsForSite("entreprenadkoll").map((l) => l.label)).toEqual(["Små hantverksbolag"]);
    expect(leadListsForSite("restaurangboken").map((l) => l.label)).toEqual(["Redovisningsbyråer", "Restauranger (SCB)", "Restauranger (Google Maps)"]);
    expect(leadListsForSite("alla")).toHaveLength(9);
    expect(leadSiteForPath("/admin/hantverkare")).toBe("entreprenadkoll");
    expect(leadSiteForPath("/admin/redovisningsbyraer")).toBe("alla");
  });
  it("lägger Bokföring under Ekonomi och Mailmallar under Koll & drift", () => {
    expect(adminSectionFor("/admin/bokforing")?.label).toBe("Ekonomi");
    expect(adminSectionFor("/admin/email-templates/")?.label).toBe("Koll & drift");
  });
  it("har bara en huvudsida under Projekt & kunder så att sajtvalet inte dubblas", () => {
    const kunder = ADMIN_SECTIONS.find((s) => s.id === "kunder");
    expect(kunder?.pages).toEqual([{ path: "/admin/projekt", label: "Projekt & kunder" }]);
  });
});
