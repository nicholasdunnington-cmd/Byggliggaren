/** A complimentary week starts immediately and lasts exactly seven days. */
export function weekActivationUpdate(siteBrand: string | null, now = new Date()) {
  if (siteBrand !== "byggliggaren") {
    throw new Error("Veckoaktivering är endast tillgänglig för Byggliggaren.");
  }
  return {
    active: true,
    current_period_end: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    cancel_at_period_end: true,
  };
}