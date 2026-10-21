import { expect, mock, test } from "bun:test";

mock.module("@/lib/error-logs.functions", () => ({ logClientError: async () => {} }));
mock.module("@/integrations/supabase/client", () => ({ supabase: { auth: { signOut: async () => {} } } }));
const { reportError } = await import("./error-reporter");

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