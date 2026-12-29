import type { AppMode } from "./app-mode";

/** Only the saved construction web app, on its two entry screens. */
export function showWebAppStoreNotice(mode: AppMode, construction: boolean, pathname: string, dismissed: boolean): boolean {
  return construction && mode.installed && !mode.native && !dismissed && (pathname === "/login" || pathname === "/projekt");
}