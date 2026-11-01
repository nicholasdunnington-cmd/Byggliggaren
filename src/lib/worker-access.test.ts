import { describe, expect, it } from "vitest";
import { hasActiveWorkerAccess } from "./worker-access";

describe("Telefonbok och arbetardokument kräver egen aktiv incheckning", () => {
  const session = { employeeId: "worker-a", checkInId: "in-a" };
  it("tillåter arbetaren på enheten som checkade in", () => {
    expect(hasActiveWorkerAccess(session, "worker-a", { id: "in-a", type: "in" })).toBe(true);
  });
  it("nekar utan en incheckningssession även om arbetar-id är känt", () => {
    expect(hasActiveWorkerAccess({}, "worker-a", { id: "in-a", type: "in" })).toBe(false);
  });
  it("nekar att välja en annan incheckad person", () => {
    expect(hasActiveWorkerAccess(session, "worker-b", { id: "in-a", type: "in" })).toBe(false);
  });
  it("nekar efter utcheckning också på annan enhet", () => {
    expect(hasActiveWorkerAccess(session, "worker-a", { id: "out-a", type: "out" })).toBe(false);
  });
  it("nekar en tidigare incheckningssession när ett nytt pass börjat", () => {
    expect(hasActiveWorkerAccess(session, "worker-a", { id: "in-new", type: "in" })).toBe(false);
  });
  it("nekar när stämpling saknas", () => {
    expect(hasActiveWorkerAccess(session, "worker-a", null)).toBe(false);
  });
});