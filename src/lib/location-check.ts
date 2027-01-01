/**
 * Browser-safe: en enda regel för platskravet, delad av mobilen och servern.
 *
 * Telefonens position har en egen felmarginal (accuracy, meter). Står personen
 * på arbetsplatsen men positionen är osäker får den osäkerheten räknas personen
 * till godo – dock aldrig mer än radien själv och aldrig mer än taket nedan, så
 * att en grov position inte kan öppna platskravet på långt håll.
 */
export const LOCATION_ALLOWANCE_MAX_METERS = 200;
/** En position som är så här noggrann behöver inte förbättras ytterligare. */
export const LOCATION_GOOD_ACCURACY_METERS = 25;

export function locationAllowance(radius: number, accuracy?: number | null): number {
  if (accuracy === undefined || accuracy === null || !Number.isFinite(accuracy) || accuracy <= 0) return 0;
  return Math.min(accuracy, radius, LOCATION_ALLOWANCE_MAX_METERS);
}

/** Sant när positionen ska godkännas för platskravet. */
export function withinLocationRadius(distance: number, radius: number, accuracy?: number | null): boolean {
  return distance <= radius + locationAllowance(radius, accuracy);
}

/** Sant när positionen säkert ligger innanför radien, även med hela felmarginalen emot sig. */
export function surelyWithinRadius(distance: number, radius: number, accuracy: number): boolean {
  return distance + accuracy <= radius;
}
