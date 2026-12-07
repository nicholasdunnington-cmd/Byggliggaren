import { describe, expect, it } from "vitest";
import { canPreregisterAppWorker, scopedCompanyIds } from "./app-project-access";
describe("limited app roles", () => {
  it("keeps builder access strictly read-only", () => {
    expect(canPreregisterAppWorker("builder")).toBe(false);
    expect(canPreregisterAppWorker("contractor")).toBe(true);
  });
  it("isolates a contractor by its assigned organisation number", () => {
    const companies = [{ id: "own", org_nr: "556000-0000" }, { id: "same", org_nr: "5560000000" }, { id: "other", org_nr: "5560000001" }, { id: "empty", org_nr: null }];
    expect(scopedCompanyIds(companies, "own")).toEqual(["own", "same"]);
    expect(scopedCompanyIds(companies, "empty")).toEqual([]);
    expect(scopedCompanyIds(companies, "unknown")).toEqual([]);
  });
});