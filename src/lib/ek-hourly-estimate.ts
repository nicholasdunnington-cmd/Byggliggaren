/** Internal fixed-price comparison, based on labour only, never material or ROT. */
export function hourlyEstimate(labour: number | null, hours: number | null, usualRate: number | null) {
  if (labour == null || hours == null || !Number.isFinite(labour) || !Number.isFinite(hours) || labour < 0 || hours <= 0) return null;
  const inclusive = labour / hours;
  return {
    inclusive: Math.round(inclusive),
    exclusive: Math.round(inclusive / 1.25),
    usualTotal: usualRate != null && usualRate > 0 ? Math.round(hours * usualRate) : null,
    belowUsual: usualRate != null && usualRate > 0 && inclusive < usualRate * 0.8,
  };
}