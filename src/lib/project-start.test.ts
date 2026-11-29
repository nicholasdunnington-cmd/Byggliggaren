import { test } from "node:test";
import assert from "node:assert/strict";
import { shouldAutoOpenNewProject, termsStartAccepted, usesSimpleProjectStart } from "./project-start";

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

test("Restaurangboken får samma korta start: formuläret öppnas självt och villkorsrutan är förkryssad", () => {
  assert.equal(usesSimpleProjectStart("personalloggen"), true);
  assert.equal(termsStartAccepted("personalloggen"), true);
  assert.equal(shouldAutoOpenNewProject({ ...base, brand: "personalloggen" }), true);
  assert.equal(shouldAutoOpenNewProject({ ...base, brand: "personalloggen", projectCount: 1 }), false);
});

test("Pizzaregistret påverkas inte", () => {
  assert.equal(shouldAutoOpenNewProject({ ...base, brand: "pizza" }), false);
  assert.equal(usesSimpleProjectStart("pizza"), false);
  assert.equal(termsStartAccepted("pizza"), false);
});
