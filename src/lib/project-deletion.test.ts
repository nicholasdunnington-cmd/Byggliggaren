import { describe, expect, it } from "vitest";
import { projectDeleteConfirmed } from "./project-deletion";

describe("projektets tvåstegsbekräftelse", () => {
  const confirmed = { construction: true, step: 2 as const, exportAcknowledged: true, text: "RADERA PERMANENT" };
  it("kräver att båda stegen har gåtts igenom", () => {
    expect(projectDeleteConfirmed({ ...confirmed, step: 1 })).toBe(false);
    expect(projectDeleteConfirmed(confirmed)).toBe(true);
  });
  it("kräver aktivt intygande om exporterade underlag", () => {
    expect(projectDeleteConfirmed({ ...confirmed, exportAcknowledged: false })).toBe(false);
    expect(projectDeleteConfirmed(confirmed)).toBe(true);
  });
  it("kräver hela slutbekräftelsen RADERA PERMANENT", () => {
    for (const text of ["", "TA BORT", "RADERA", "RADERA PERMANENT EXTRA"]) {
      expect(projectDeleteConfirmed({ ...confirmed, text })).toBe(false);
    }
    expect(projectDeleteConfirmed({ ...confirmed, text: " radera permanent " })).toBe(true);
  });
  it("behåller övriga varumärkens befintliga bekräftelse", () => {
    expect(projectDeleteConfirmed({ construction: false, step: 1, exportAcknowledged: false, text: "TA BORT" })).toBe(true);
    expect(projectDeleteConfirmed({ ...confirmed, construction: false })).toBe(false);
  });
});