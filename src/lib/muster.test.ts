import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { peopleOnSite } from "./muster";
import { joinRole, splitRole, safetyRank } from "./safety-roles";

const emp = (name: string) => ({ name, companies: { name: "Bygg AB" } });
describe("återsamlingslista", () => {
  it("tar bara med den som senast checkade in", () => {
    const rows = [
      { employee_id: "a", type: "out", ts: "2026-11-20T15:00:00Z", employees: emp("Anna") },
      { employee_id: "a", type: "in", ts: "2026-11-20T07:00:00Z", employees: emp("Anna") },
      { employee_id: "b", type: "in", ts: "2026-11-20T08:00:00Z", employees: emp("Bo") },
    ];
    assert.deepEqual(peopleOnSite(rows, new Date("2026-11-20T16:00:00Z")).map((p) => p.name), ["Bo"]);
  });
  it("markerar öppen incheckning från tidigare dag", () => {
    const rows = [{ employee_id: "b", type: "in", ts: "2026-11-18T08:00:00Z", employees: emp("Bo") }];
    assert.equal(peopleOnSite(rows, new Date("2026-11-20T09:00:00Z"))[0]?.earlierDay, true);
  });
});
describe("BAS-roller", () => {
  it("sparar BAS-U först i rollen och behåller yrket", () => assert.equal(joinRole("Snickare", ["BAS-U"]), "BAS-U · Snickare"));
  it("läser tillbaka yrke och BAS-roll", () => assert.deepEqual(splitRole("BAS-U · Snickare"), { base: "Snickare", tags: ["BAS-U"] }));
  it("BAS-U sorteras före vanliga arbetare", () => assert.ok(safetyRank("BAS-U · Snickare") < safetyRank("Snickare")));
});
