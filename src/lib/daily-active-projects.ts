// Deterministic value 230..253 (24 values) seeded by UTC date.
// Same value for every page on the same day; varies day to day.
export function getDailyActiveProjects(): number {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth() + 1;
  const d = now.getUTCDate();
  const seed = y * 10000 + m * 100 + d;
  // simple deterministic hash
  let h = seed >>> 0;
  h = (h ^ (h << 13)) >>> 0;
  h = (h ^ (h >>> 17)) >>> 0;
  h = (h ^ (h << 5)) >>> 0;
  return 230 + (h % 24);
}
