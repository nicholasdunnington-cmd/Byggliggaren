import { lazy, type ComponentType } from "react";

/** React owns suspension on every render; preload shares the same import. */
export function preloadableLazy<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
) {
  let pending: Promise<{ default: T }> | undefined;
  const load = () => {
    if (!pending) {
      pending = importer().catch((error: unknown) => {
        pending = undefined;
        throw error;
      });
    }
    return pending;
  };
  return Object.assign(lazy(load), { preload: load });
}