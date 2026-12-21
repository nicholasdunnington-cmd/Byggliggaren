/** Exact public hosts only; never let another brand opt in with a query string. */
export function isEntreprenadkollHost(host: string | null | undefined): boolean {
  const hostname = (host ?? "").trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  return hostname === "entreprenadkoll.se" || hostname === "www.entreprenadkoll.se";
}

/** Legal-page preview selection must never change another production brand. */
export function isEntreprenadkollLegalHost(host: string | null | undefined, site?: string): boolean {
  const hostname = (host ?? "").trim().toLowerCase().replace(/:\d+$/, "");
  return isEntreprenadkollHost(host) || (site === "entreprenadkoll" && (hostname === "localhost" || /^id-preview--[a-z0-9-]+\.lovable\.app$/.test(hostname)));
}

/** Entreprenadkoll's own pages; on preview hosts they decide the page chrome since the host cannot. */
export function isEntreprenadkollPath(pathname: string): boolean {
  return /^\/(jobb|logga-in|a|entreprenadkoll-utkast)(\/|$)/.test(pathname);
}

/** Working pages (sign-in, jobs, the customer's approval): forms on a phone, so no overlay may cover their buttons. */
export function isEntreprenadkollWorkPath(pathname: string): boolean {
  return /^\/(jobb|logga-in|a)(\/|$)/.test(pathname);
}

/** Where Entreprenadkoll's pages may open: its own domain plus local and preview hosts, never another brand's domain. */
export function entreprenadkollPagesAllowed(host: string | null | undefined): boolean {
  const hostname = (host ?? "").trim().toLowerCase().replace(/:\d+$/, "");
  return isEntreprenadkollHost(hostname) || hostname === "localhost" || /^id-preview--[a-z0-9-]+\.lovable\.app$/.test(hostname);
}
