type Activity = { session_id: string; path: string; ts: string; site?: string; event_name?: string; meta?: any };

/** Cumulative checkpoints are idempotent; hidden time is never added by the clock. */
export function createVisibleClock(now: number, visible: boolean) {
  let since: number | null = visible ? now : null;
  let elapsed = 0;
  return {
    sample(now: number, visible: boolean) {
      if (since !== null) elapsed += Math.max(0, now - since);
      since = visible ? now : null;
      return elapsed;
    },
  };
}

export function visitorTime(views: Activity[], events: Activity[]) {
  const checkpoints = new Map<string, number>();
  const measuredSessions = new Set<string>();
  const sessionKey = (r: Activity) => `${r.site ?? "byggliggaren"}:${r.session_id}`;
  for (const e of events) {
    if (e.event_name !== "page_time" || typeof e.meta?.page_id !== "string") continue;
    const ms = e.meta.active_ms;
    if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) continue;
    const key = `${sessionKey(e)}:${e.meta.page_id}`;
    measuredSessions.add(sessionKey(e));
    checkpoints.set(key, Math.max(checkpoints.get(key) ?? 0, ms));
  }
  let estimatedSeconds = 0;
  const legacy = new Map<string, number[]>();
  for (const v of views) {
    if (measuredSessions.has(sessionKey(v))) continue;
    const times = legacy.get(sessionKey(v)) ?? [];
    times.push(Date.parse(v.ts));
    legacy.set(sessionKey(v), times);
  }
  for (const times of legacy.values()) {
    times.sort((a, b) => a - b);
    for (let i = 1; i < times.length; i++) {
      const gap = (times[i] - times[i - 1]) / 1000;
      if (gap > 0 && gap < 600) estimatedSeconds += gap;
    }
  }
  const measuredSeconds = [...checkpoints.values()].reduce((a, b) => a + b, 0) / 1000;
  return { totalSeconds: measuredSeconds + estimatedSeconds, estimatedSeconds, hasMeasured: checkpoints.size > 0 };
}