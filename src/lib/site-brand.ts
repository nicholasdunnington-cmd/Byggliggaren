import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

export type SiteBrand = "byggliggaren" | "pizza";

const brandFromHost = (host: string | undefined | null): SiteBrand =>
  host && /pizza(ria)?registret\.se/i.test(host) ? "pizza" : "byggliggaren";

/** Vilken sajt besökaren är på, baserat på domänen (fungerar både vid SSR och i webbläsaren). */
export const getSiteBrand = createIsomorphicFn()
  .server(() => brandFromHost(getRequestHeader("x-forwarded-host") || getRequestHeader("host")))
  .client(() => brandFromHost(window.location.hostname));
