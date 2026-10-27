import { expect, test } from "bun:test";
import { preloadableLazy } from "./preloadable-lazy";

test("preload and repeated loads share one import", async () => {
  let calls = 0;
  const Page = () => null;
  const component = preloadableLazy(async () => {
    calls += 1;
    return { default: Page };
  });
  const first = component.preload();
  expect(component.preload()).toBe(first);
  expect((await first).default).toBe(Page);
  await component.preload();
  expect(calls).toBe(1);
});

test("failed preload remains actionable and can retry", async () => {
  let calls = 0;
  const Page = () => null;
  const component = preloadableLazy(async () => {
    calls += 1;
    if (calls === 1) throw new Error("import failed");
    return { default: Page };
  });
  await expect(component.preload()).rejects.toThrow("import failed");
  expect((await component.preload()).default).toBe(Page);
  expect(calls).toBe(2);
});