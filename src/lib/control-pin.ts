/** Reject out-of-range samples rather than biasing a four-digit temporary code. */
export function controlPinFromSample(sample: number): string | null {
  if (!Number.isInteger(sample) || sample < 0 || sample >= 60000) return null;
  return (sample % 10000).toString().padStart(4, "0");
}

export function validControlPin(value: string): boolean {
  return /^\d{4}$/.test(value);
}