import { test } from "node:test";
import assert from "node:assert/strict";
import { startsOnMyShifts, opensNewProjectAsPage, shouldAutoOpenNewProject, shouldShowColleaguePrompt, termsStartAccepted, usesSimpleProjectStart } from "./project-start";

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

const confirmed = { brand: "byggliggaren", onOverview: true, active: true, isOwner: true, projectId: "p1", confirmedProjectId: "p1" };

test("kollegelänken visas först efter bekräftad aktivering", () => {
  assert.equal(shouldShowColleaguePrompt(confirmed), true);
  assert.equal(shouldShowColleaguePrompt({ ...confirmed, active: false }), false);
  assert.equal(shouldShowColleaguePrompt({ ...confirmed, confirmedProjectId: null }), false);
});

test("kollegelänken visas endast för ägaren på projektets översikt", () => {
  assert.equal(shouldShowColleaguePrompt({ ...confirmed, isOwner: false }), false);
  assert.equal(shouldShowColleaguePrompt({ ...confirmed, onOverview: false }), false);
  assert.equal(shouldShowColleaguePrompt({ ...confirmed, projectId: "p2" }), false);
});

test("kollegelänken berör inte restaurang eller pizza", () => {
  assert.equal(shouldShowColleaguePrompt({ ...confirmed, brand: "personalloggen" }), false);
  assert.equal(shouldShowColleaguePrompt({ ...confirmed, brand: "pizza" }), false);
});

test("Nytt projekt är en egen sida bara i App Store-appen", () => {
  assert.equal(opensNewProjectAsPage({ native: true, requested: true }), true);
  assert.equal(opensNewProjectAsPage({ native: false, requested: true }), false);
  assert.equal(opensNewProjectAsPage({ native: true, requested: false }), false);
});

test("Restaurangboken: personal utan egen verksamhet landar på Mina pass, ansvariga på sina verksamheter", () => {
  assert.equal(startsOnMyShifts({ brand: "personalloggen", projectCount: 0, staffCount: 1 }), true);
  assert.equal(startsOnMyShifts({ brand: "personalloggen", projectCount: 1, staffCount: 1 }), false);
  assert.equal(startsOnMyShifts({ brand: "personalloggen", projectCount: 0, staffCount: 0 }), false);
  assert.equal(startsOnMyShifts({ brand: "byggliggaren", projectCount: 0, staffCount: 1 }), false);
});

test("personal möts inte av formuläret för ny verksamhet", () => {
  assert.equal(shouldAutoOpenNewProject({ ...base, brand: "personalloggen", staff: true }), false);
});
