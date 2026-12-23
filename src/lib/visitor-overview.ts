/** Limit the displayed overview only; retain all activity for analytics. */
export function latestOverviewVisitors<T extends { lastSeen: string }>(visitors: readonly T[]): T[] {
  return [...visitors]
    .sort((a, b) => b.lastSeen.localeCompare(a.lastSeen))
    .slice(0, 100);
}

/** Only recorded playback, never a click or a guessed historic viewing. */
export function startedFilmSites(events: readonly { event_name: string; target: string | null; site?: string | null }[]): string[] {
  const sites = new Set<string>();
  for (const event of events) {
    if (event.event_name !== "film_started" || event.target !== event.site) continue;
    if (event.site === "byggliggaren") sites.add("Byggliggaren");
    if (event.site === "personalloggen") sites.add("Restaurangboken");
    if (event.site === "entreprenadkoll") sites.add("Entreprenadkoll");
  }
  return [...sites];
}
