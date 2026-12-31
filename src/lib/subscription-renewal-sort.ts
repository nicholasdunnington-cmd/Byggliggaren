export const DEFAULT_SUBSCRIPTION_SORT = { key: "renewal", dir: "asc" } as const;

/** Missing renewal dates stay below dated subscriptions in either direction. */
export function compareSubscriptionRenewal(a: number | null, b: number | null, dir: "asc" | "desc") {
  if (a == null) return b == null ? 0 : 1;
  if (b == null) return -1;
  return (a - b) * (dir === "asc" ? 1 : -1);
}