/** Limit the displayed overview only; retain all activity for analytics. */
export function latestOverviewVisitors<T extends { lastSeen: string }>(visitors: readonly T[]): T[] {
  return [...visitors]
    .sort((a, b) => b.lastSeen.localeCompare(a.lastSeen))
    .slice(0, 100);
}