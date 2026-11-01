import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { hasActiveWorkerAccess } from "./worker-access";

describe("Telefonbok och arbetardokument kräver egen aktiv incheckning", () => {
  const session = { employeeId: "worker-a", checkInId: "in-a" };
  it("tillåter arbetaren på enheten som checkade in", () => {
    assert.equal(hasActiveWorkerAccess(session, "worker-a", { id: "in-a", type: "in" }), true);
  });
  it("nekar utan en incheckningssession även om arbetar-id är känt", () => {
    assert.equal(hasActiveWorkerAccess({}, "worker-a", { id: "in-a", type: "in" }), false);
  });
  it("nekar att välja en annan incheckad person", () => {
    assert.equal(hasActiveWorkerAccess(session, "worker-b", { id: "in-a", type: "in" }), false);
  });
  it("nekar efter utcheckning också på annan enhet", () => {
    assert.equal(hasActiveWorkerAccess(session, "worker-a", { id: "out-a", type: "out" }), false);
  });
  it("nekar en tidigare incheckningssession när ett nytt pass börjat", () => {
    assert.equal(hasActiveWorkerAccess(session, "worker-a", { id: "in-new", type: "in" }), false);
  });
  it("nekar när stämpling saknas", () => {
    assert.equal(hasActiveWorkerAccess(session, "worker-a", null), false);
  });
});