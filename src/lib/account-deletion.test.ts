import { describe, expect, it } from "vitest";
import { accountDeleteConfirmed, accountDeletionBlock } from "./account-deletion";

describe("radera eget konto", () => {
  it("stoppar konton som äger projekt, så att stämplingar aldrig raderas", () => {
    expect(accountDeletionBlock({ ownedProjects: 1, isAdmin: false })).toBe("owns_projects");
    expect(accountDeletionBlock({ ownedProjects: 3, isAdmin: true })).toBe("owns_projects");
  });

  it("tillåter konton utan egna projekt", () => {
    expect(accountDeletionBlock({ ownedProjects: 0, isAdmin: false })).toBeNull();
  });

  it("stoppar tjänstens administratörskonton", () => {
    expect(accountDeletionBlock({ ownedProjects: 0, isAdmin: true })).toBe("admin");
  });

  it("kräver ordet RADERA som bekräftelse", () => {
    expect(accountDeleteConfirmed("RADERA")).toBe(true);
    expect(accountDeleteConfirmed(" radera ")).toBe(true);
    expect(accountDeleteConfirmed("")).toBe(false);
    expect(accountDeleteConfirmed("RADERA KONTO")).toBe(false);
  });
});
