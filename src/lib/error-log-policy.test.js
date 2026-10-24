import { expect, test } from "bun:test";
import { isHarmlessError } from "./error-log-policy";

test("browser layout notification loops are ignored", () => {
  expect(isHarmlessError({ message: "ResizeObserver loop completed with undelivered notifications." })).toBe(true);
  expect(isHarmlessError({ message: "ResizeObserver loop limit exceeded" })).toBe(true);
  expect(isHarmlessError({ message: "ResizeObserver initialization failed" })).toBe(false);
});

test("only confirmed camera permission denial is ignored", () => {
  const row = { message: "QR camera start failed", source: "qr-scanner", reason: "NotAllowedError: Permission denied" };
  expect(isHarmlessError(row)).toBe(true);
  expect(isHarmlessError({ ...row, reason: "NotReadableError: Could not start video source" })).toBe(false);
  expect(isHarmlessError({ ...row, reason: "SecurityError: Invalid security context" })).toBe(false);
  expect(isHarmlessError({ ...row, source: "payments" })).toBe(false);
});

test("injected browser tooling requires stack evidence", () => {
  const row = { message: "Cannot redefine property: browserAction", stack: "at UtilityScript.evaluate (<anonymous>:370:30)" };
  expect(isHarmlessError(row)).toBe(true);
  expect(isHarmlessError({ ...row, stack: "at application.init (/assets/app.js:2:5)" })).toBe(false);
});

test("actual logged application crashes remain visible", () => {
  for (const message of ["Cannot read properties of undefined (reading 'routeId')", "Minified React error #418;", "Minified React error #422;", "Minified React error #520;", "Invariant failed", "Seroval Error (step: 3)", "Payment failed to fetch invoice"]) {
    expect(isHarmlessError({ message })).toBe(false);
  }
});