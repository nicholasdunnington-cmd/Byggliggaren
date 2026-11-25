import { test } from "node:test";
import assert from "node:assert/strict";
import { shouldAutoOpenNewProject, usesSimpleProjectStart } from "./project-start";

const base = { brand: "byggliggaren", loaded: true, projectCount: 0, alreadyOffered: false };

test("Nytt projekt öppnas automatiskt för inloggad användare med 0 projekt", () => {
  assert.equal(shouldAutoOpenNewProject(base), true);
});

test("öppnas inte automatiskt när användaren redan har ett projekt", () => {
  assert.equal(shouldAutoOpenNewProject({ ...base, projectCount: 1 }), false);
});

test("öppnas bara en gång per besök och inte innan projektlistan laddats", () => {
  assert.equal(shouldAutoOpenNewProject({ ...base, alreadyOffered: true }), false);
  assert.equal(shouldAutoOpenNewProject({ ...base, loaded: false }), false);
});

test("Restaurangboken och Pizzaregistret påverkas inte", () => {
  for (const brand of ["personalloggen", "pizza"]) {
    assert.equal(shouldAutoOpenNewProject({ ...base, brand }), false);
    assert.equal(usesSimpleProjectStart(brand), false);
  }
});
