import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { requiresSafetyPlan, matchesPlanChallenge } from "./safety-plan";
describe("Arbetsmiljöplan för Byggliggarens dokumenttillägg", () => {
  const project = { site_brand: "byggliggaren", documents_addon_active: true, safety_plan_required: true };
  it("kräver godkännande när projektadmin slagit på kravet", () => assert.equal(requiresSafetyPlan(project), true));
  it("kräver inget godkännande som standard", () => assert.equal(requiresSafetyPlan({ ...project, safety_plan_required: false }), false));
  it("gäller endast aktiverat dokumenttillägg", () => assert.equal(requiresSafetyPlan({ ...project, documents_addon_active: false }), false));
  it("påverkar aldrig pizzaprojekt", () => assert.equal(requiresSafetyPlan({ ...project, site_brand: "pizza" }), false));
  it("påverkar aldrig restaurangprojekt", () => assert.equal(requiresSafetyPlan({ ...project, site_brand: "personalloggen" }), false));
  const challenge = { employeeId: "worker-a", version: "plan-1", expires: 1000 };
  it("binder planlänken till vald arbetare", () => assert.equal(matchesPlanChallenge(challenge, "worker-b", "plan-1", 500), false));
  it("kräver nytt godkännande när planen ersätts", () => assert.equal(matchesPlanChallenge(challenge, "worker-a", "plan-2", 500), false));
  it("nekar en utgången planlänk", () => assert.equal(matchesPlanChallenge(challenge, "worker-a", "plan-1", 1000), false));
  it("godtar aktuell arbetare och planversion", () => assert.equal(matchesPlanChallenge(challenge, "worker-a", "plan-1", 500), true));
});