import { expect, test } from "bun:test";
import { alertFingerprint, classifyCriticalError, errorAlertSubject, stockholmDay } from "./error-alert-policy";

const crash = { message: "Cannot read properties of undefined (reading 'name')", source: "router.onCatch" };

test("payment failures always alert", () => {
  const alert = classifyCriticalError({ source: "stripe.checkout", message: "Stripe checkout failed: No such price" });
  expect(alert?.key).toBe("payment");
});

test("recoverable rendering mismatches never alert, even for signed-in users", () => {
  for (const message of [
    "Minified React error #418; visit https://react.dev/errors/418?args[]=HTML",
    "Minified React error #520; visit https://react.dev/errors/520",
    "A tree hydrated but some attributes of the server rendered HTML didn't match the client properties.",
  ]) {
    expect(classifyCriticalError({ message, source: "window.error", path: "/login", user_id: "u1" })).toBeNull();
    expect(classifyCriticalError({ message, source: "router.onCatch", path: "/projects/1", user_id: "u1" })).toBeNull();
  }
});

test("background noise without a crashed page does not alert", () => {
  expect(classifyCriticalError({ message: "undefined is not an object (evaluating 't.routeId')", source: "console.error", path: "/login" })).toBeNull();
  expect(classifyCriticalError({ message: "null is not an object (evaluating 's.postMessage')", source: "unhandledrejection", path: "/checkin/abc", user_id: "u1" })).toBeNull();
});

test("data and permission failures alert from any source", () => {
  expect(classifyCriticalError({ message: "permission denied for table projects", source: "console.error" })?.key).toBe("data");
  expect(classifyCriticalError({ message: 'new row violates row-level security policy for table "events"', source: "unhandledrejection" })?.key).toBe("data");
});

test("crashes on check-in, diary and project pages alert without sign-in", () => {
  expect(classifyCriticalError({ ...crash, path: "/checkin/abc" })?.key).toBe("checkin");
  expect(classifyCriticalError({ ...crash, path: "/projects/1/dagbok" })?.key).toBe("diary");
  expect(classifyCriticalError({ ...crash, path: "/projects/1/timmar" })?.key).toBe("project");
  expect(classifyCriticalError({ ...crash, path: "/projekt" })?.key).toBe("project");
});

test("a crash elsewhere alerts only for a signed-in user or many visitors", () => {
  const row = { ...crash, path: "/personalliggare-system" };
  expect(classifyCriticalError(row)).toBeNull();
  expect(classifyCriticalError(row, { distinctVisitors: 4 })).toBeNull();
  expect(classifyCriticalError(row, { distinctVisitors: 5 })?.key).toBe("widespread");
  expect(classifyCriticalError({ ...row, user_id: "u1" })?.key).toBe("signed-in");
});

test("already classified harmless errors never alert", () => {
  expect(classifyCriticalError({ message: "ResizeObserver loop limit exceeded", source: "router.onCatch", path: "/checkin/abc" })).toBeNull();
});

test("the same error type shares one fingerprint across ids and builds", () => {
  const alert = classifyCriticalError({ ...crash, path: "/checkin/abc" });
  const a = alertFingerprint(alert, { message: "Request 8f3a1 failed at https://byggliggaren.com/assets/index-CU3jObPN.js:9:68887" });
  const b = alertFingerprint(alert, { message: "Request 77c02 failed at https://byggliggaren.com/assets/index-5wAHpNXQ.js:9:1" });
  expect(a).toBe(b);
  expect(alertFingerprint(alert, { message: "Something else failed" })).not.toBe(a);
});

test("subject and day follow the agreed format and Swedish time", () => {
  expect(errorAlertSubject("Incheckningen kraschade")).toBe("Byggliggaren – Åtgärd krävs: Incheckningen kraschade");
  expect(stockholmDay(new Date("2026-12-02T23:30:00Z"))).toBe("2026-12-03");
});
