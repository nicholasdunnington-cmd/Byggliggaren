import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";

export type SiteBrand = "byggliggaren" | "pizza" | "personalloggen";

const brandFromHost = (host: string | undefined | null): SiteBrand => {
  if (host && /(restaurangboken|personalloggen)\.se/i.test(host)) return "personalloggen";
  if (host && /pizza(ria)?registret\.se/i.test(host)) return "pizza";
  return "byggliggaren";
};

/** Vilken sajt besökaren är på, baserat på domänen (fungerar både vid SSR och i webbläsaren). */
export const getSiteBrand = createIsomorphicFn()
  .server(() => brandFromHost(getRequestHeader("x-forwarded-host") || getRequestHeader("host")))
  .client(() => {
    const host = window.location.hostname;
    if (host === "localhost" || /^id-preview--.*\.lovable\.app$/.test(host)) {
      const preview = readPreviewSite();
      if (preview === "personalloggen" || preview === "pizza") return preview;
    }
    return brandFromHost(host);
  });

/** Förhandsvisning: ?site=... sparas i fliken så valet följer med vid klick på länkar. */
export function readPreviewSite(): string | null {
  try {
    const p = new URLSearchParams(window.location.search).get("site");
    if (p) {
      window.sessionStorage.setItem("preview-site", p);
      return p;
    }
    return window.sessionStorage.getItem("preview-site");
  } catch {
    return null;
  }
}
