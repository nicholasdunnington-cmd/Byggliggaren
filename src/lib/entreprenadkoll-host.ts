/** Exact public hosts only; never let another brand opt in with a query string. */
export function isEntreprenadkollHost(host: string | null | undefined): boolean {
  const hostname = (host ?? "").trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  return hostname === "entreprenadkoll.se" || hostname === "www.entreprenadkoll.se";
}