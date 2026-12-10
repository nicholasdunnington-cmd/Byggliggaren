/** Explicit opt-in; ordinary QR check-in is unchanged. */
export function isCheckinKiosk(value: unknown): boolean { return value === "1"; }
export const KIOSK_CONFIRMATION_MS = 2500;
export const KIOSK_IDLE_MS = 60000;
