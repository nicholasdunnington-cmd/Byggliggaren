import { describe, expect, it } from "vitest";
import { appBackTarget } from "./app-back";
import { constructionMenuItems } from "./construction-app-menu";

describe("Byggliggarens rena appmeny", () => {
  it("visar tilläggets tre sidor även utan tillägget, men inte inställningarna", () => {
    expect(constructionMenuItems("work", "bygg", false).map(i => i.to)).toEqual(["/projects/$id/dokument", "/projects/$id/dagbok", "/projects/$id/skyddsrond"]);
    expect(constructionMenuItems("settings", "bygg", false).some(i => i.to === "/projects/$id/skyddsrond-installningar")).toBe(false);
    expect(constructionMenuItems("settings", "bygg", true).some(i => i.to === "/projects/$id/skyddsrond-installningar")).toBe(true);
  });
  it("visar inte byggtillägget för andra branscher", () => {
    expect(constructionMenuItems("overview", "fordonsservice", true).some(i => i.to === "/projects/$id/arbetsmiljo")).toBe(false);
    expect(constructionMenuItems("work", "fordonsservice", true)).toEqual([]);
    expect(constructionMenuItems("settings", "fordonsservice", true).some(i => i.to === "/projects/$id/skyddsrond-installningar")).toBe(false);
  });
  it("går från översikten till alla projekt och från blockmenyerna till översikten", () => {
    expect(appBackTarget("/projects/abc/", "byggliggaren")).toEqual({ label: "Alla projekt", to: "/projekt" });
    for (const section of ["team", "live", "print", "tid", "arbetsmiljo", "installningar"]) {
      expect(appBackTarget(`/projects/abc/${section}`, "byggliggaren")).toEqual({ label: "Översikt", to: "/projects/$id", id: "abc" });
    }
  });
  it("går från varje underblock ett steg upp, även efter direktöppning", () => {
    for (const section of ["time", "work", "settings"] as const) {
      const target = { time: { label: "Tid & liggare", to: "/projects/$id/tid" }, work: { label: "Arbetsmiljö & dagbok", to: "/projects/$id/arbetsmiljo" }, settings: { label: "Inställningar", to: "/projects/$id/installningar" } }[section];
      for (const item of constructionMenuItems(section, "bygg", true)) expect(appBackTarget(item.to.replace("$id", "abc"), "byggliggaren")).toEqual({ ...target, id: "abc" });
    }
    expect(appBackTarget("/projects/abc/fortnox", "byggliggaren")).toEqual({ label: "Inställningar", to: "/projects/$id/installningar", id: "abc" });
  });
});