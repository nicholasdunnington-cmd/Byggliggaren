import { describe, expect, it } from "vitest";
import { appBackTarget } from "./app-back";

describe("Restaurangbokens app – tillbaka ett steg upp", () => {
  it("går från Översikt till verksamheterna", () => {
    expect(appBackTarget("/projects/abc/", "personalloggen")).toEqual({ label: "Alla verksamheter", to: "/projekt" });
  });
  it("går från huvuddelar och blockmenyer till Översikt", () => {
    for (const path of ["schema", "team", "egenkontroll", "tid", "installningar"]) {
      expect(appBackTarget(`/projects/abc/${path}`, "personalloggen")).toEqual({ label: "Översikt", to: "/projects/$id", id: "abc" });
    }
  });
  it("går från tidsidor till Tid & liggare", () => {
    for (const path of ["timmar", "history", "inspection", "loneunderlag"]) {
      expect(appBackTarget(`/projects/abc/${path}`, "personalloggen")).toEqual({ label: "Tid & liggare", to: "/projects/$id/tid", id: "abc" });
    }
  });
  it("går från inställningssidor till Inställningar", () => {
    for (const path of ["uppgifter", "incheckning", "funktioner", "autologout", "access", "abonnemang"]) {
      expect(appBackTarget(`/projects/abc/${path}`, "personalloggen")).toEqual({ label: "Inställningar", to: "/projects/$id/installningar", id: "abc" });
    }
  });
  it("ändrar inte andra varumärkens tillbakalänkar", () => {
    for (const brand of ["byggliggaren", "pizza"]) {
      expect(appBackTarget("/projects/abc/history", brand)).toEqual({ label: "Alla projekt", to: "/projekt" });
      expect(appBackTarget("/projects/abc/print", brand)).toEqual({ label: "Tillbaka till projektet", to: "/projects/$id", id: "abc" });
    }
  });
});