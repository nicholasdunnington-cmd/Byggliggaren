type ScrollEvent = { session_id: string; path: string; site?: string; event_name?: string; meta?: any };

/** How far down the page the visitor has seen, 0–100 %. Short pages count as fully seen. */
export function scrollPercent(scrollY: number, viewportHeight: number, documentHeight: number): number {
  if (!(documentHeight > 0) || !(viewportHeight > 0)) return 0;
  if (documentHeight <= viewportHeight) return 100;
  const pct = Math.round(((Math.max(0, scrollY) + viewportHeight) / documentHeight) * 100);
  return Math.min(100, Math.max(0, pct));
}

/** Deepest scroll per page view; checkpoints are cumulative, so the maximum per page_id wins. */
export function pageViewScrolls(events: ScrollEvent[]) {
  const byView = new Map<string, { path: string; pct: number }>();
  for (const e of events) {
    if (e.event_name !== "page_time" || typeof e.meta?.page_id !== "string") continue;
    const pct = e.meta.scroll_pct;
    if (typeof pct !== "number" || !Number.isFinite(pct) || pct < 0) continue;
    const key = `${e.site ?? "byggliggaren"}:${e.session_id}:${e.meta.page_id}`;
    const prev = byView.get(key);
    byView.set(key, { path: e.path, pct: Math.min(100, Math.max(prev?.pct ?? 0, pct)) });
  }
  return [...byView.values()];
}

export const READ_TO_END_PCT = 90;

/** Average deepest scroll per page and how many page views reached the end. */
export function scrollByPath(events: ScrollEvent[]) {
  const stats = new Map<string, { total: number; samples: number; readToEnd: number }>();
  for (const { path, pct } of pageViewScrolls(events)) {
    const s = stats.get(path) ?? { total: 0, samples: 0, readToEnd: 0 };
    s.total += pct;
    s.samples += 1;
    if (pct >= READ_TO_END_PCT) s.readToEnd += 1;
    stats.set(path, s);
  }
  return new Map([...stats].map(([path, s]) => [path, { avg: Math.round(s.total / s.samples), samples: s.samples, readToEnd: s.readToEnd }]));
}

/** A single visitor's deepest scroll per page across all their visits. */
export function maxScrollByPath(events: ScrollEvent[]) {
  const out = new Map<string, number>();
  for (const { path, pct } of pageViewScrolls(events)) out.set(path, Math.max(out.get(path) ?? 0, pct));
  return out;
}
