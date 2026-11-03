import { expect, mock, test } from "bun:test";

mock.module("@/lib/error-logs.functions", () => ({ logClientError: async () => {} }));
mock.module("@/integrations/supabase/client", () => ({ supabase: { auth: { signOut: async () => {} } } }));
const { reportError, initErrorReporter } = await import("./error-reporter");

test("Safari dispatcher crash reloads once and is loop-protected", async () => {
  const storage = new Map();
  let reloads = 0;
  globalThis.sessionStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };
  globalThis.window = { location: { reload: () => { reloads += 1; } } };
  const message = "TypeError: null is not an object (evaluating 'resolveDispatcher().use')";
  await reportError({ message });
  await reportError({ message });
  expect(reloads).toBe(1);
});

test("caught router dispatcher crash recovers when a format string precedes the Error", () => {
  const storage = new Map();
  let reloads = 0;
  globalThis.sessionStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };
  globalThis.window = {
    location: { reload: () => { reloads += 1; } },
    addEventListener: () => {},
  };
  const original = console.error;
  console.error = () => {};
  try {
    initErrorReporter();
    const error = new TypeError("null is not an object (evaluating 'resolveDispatcher().use')");
    console.error("%o\n\nThe above error occurred in the <%s> component.", error, "AwaitInner");
    console.error("Router caught an error", error);
    expect(reloads).toBe(1);
  } finally {
    console.error = original;
  }
});

test("router boundary recovery does not depend on rendering its hook-based error screen", async () => {
  const storage = new Map();
  let reloads = 0;
  globalThis.sessionStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  };
  globalThis.window = { location: { reload: () => { reloads += 1; } } };
  mock.module("@tanstack/react-router", () => ({ createRouter: (options) => options }));
  mock.module("../routeTree.gen", () => ({ routeTree: {} }));
  const { getRouter } = await import("../router");
  const router = getRouter();
  const error = new TypeError("null is not an object (evaluating 'resolveDispatcher().use')");
  router.defaultOnCatch(error, { componentStack: "AwaitInner" });
  router.defaultOnCatch(error, { componentStack: "AwaitInner" });
  expect(reloads).toBe(1);
});