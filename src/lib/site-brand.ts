import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

export type SiteBrand = "byggliggaren" | "pizza" | "personalloggen";

const brandFromHost = (host: string | undefined | null): SiteBrand => {
  if (host && /personalloggen\.se/i.test(host)) return "personalloggen";
  if (host && /pizza(ria)?registret\.se/i.test(host)) return "pizza";
  return "byggliggaren";
};

/** Vilken sajt besökaren är på, baserat på domänen (fungerar både vid SSR och i webbläsaren). */
export const getSiteBrand = createIsomorphicFn()
  .server(() => brandFromHost(getRequestHeader("x-forwarded-host") || getRequestHeader("host")))
  .client(() => brandFromHost(window.location.hostname));
