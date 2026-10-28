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

test("wallet injection from the uploaded inline document frame is ignored, not app errors", () => {
  const row = {
    message: "undefined is not an object (evaluating 'window.ethereum.selectedAddress = undefined')",
    source: "window.error",
    reason: "https://byggliggaren.com/checkin/f07a51dcfdd6ff38a81e1620:1:16",
    stack: "global code@https://byggliggaren.com/checkin/f07a51dcfdd6ff38a81e1620:1:16",
  };
  expect(isHarmlessError(row)).toBe(true);
  expect(isHarmlessError({ ...row, stack: null })).toBe(false);
  expect(isHarmlessError({ ...row, stack: "at init (https://byggliggaren.com/assets/app.js:1:16)" })).toBe(false);
  expect(isHarmlessError({ ...row, source: "payments" })).toBe(false);
});
test("Firefox iOS reader injection is ignored only from the inline document", () => {
  const row = { message: "Can't find variable: __firefox__", source: "window.error", reason: "https://byggliggaren.com/checkin/f07a51dcfdd6ff38a81e1620:1:12" };
  expect(isHarmlessError(row)).toBe(true);
  expect(isHarmlessError({ ...row, message: "undefined is not an object (evaluating 'window.__firefox__.reader')" })).toBe(true);
  expect(isHarmlessError({ ...row, reason: "https://byggliggaren.com/assets/index-abc.js:10:5" })).toBe(false);
});

test("router invariant is ignored only for search crawlers", () => {
  const ua = "Mozilla/5.0 (Macintosh) Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)";
  expect(isHarmlessError({ message: "Invariant failed", user_agent: ua })).toBe(true);
  expect(isHarmlessError({ message: "Invariant failed", user_agent: "Mozilla/5.0 (iPhone) Safari/604.1" })).toBe(false);
});
