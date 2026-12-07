import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { NATIVE_APP_UA, readAppMode } from "./app-mode";

/**
 * Appskalet känns igen redan på servern via sitt tillägg i webbläsarnamnet, så en sida som aldrig
 * mellanlagras (t.ex. inloggningen) kan visa appens utformning direkt i stället för att byta efter laddning.
 * Används inte på sidor som mellanlagras delat – de ska se likadana ut för alla.
 */
export const requestIsNativeApp = createIsomorphicFn()
  .server(() => NATIVE_APP_UA.test(getRequestHeader("user-agent") ?? ""))
  .client(() => readAppMode().native);
