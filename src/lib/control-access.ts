/**
 * Regler för Skatteverkets kontrollbesök (webbläsarsäkra, delas av sidor och server).
 * Personalliggaren visas aldrig för den som bara skannar skylten: projektets ägare eller
 * en administratör måste låsa upp, och upplåsningen gäller en begränsad tid.
 */
export const CONTROL_UNLOCK_HOURS = 2;
/** En obesvarad begäran kan låsas upp så här länge; därefter behövs en ny. */
export const CONTROL_PENDING_HOURS = 2;
export const CONTROL_MAX_REQUESTS_PER_HOUR = 4;
export const CONTROL_MAX_REQUESTS_PER_DAY = 12;

export type ControlState = "pending" | "approved" | "denied" | "expired";

export function controlState(row: { status: string; created_at: string; expires_at: string | null }, now = Date.now()): ControlState {
  if (row.status === "denied") return "denied";
  if (row.status === "approved") return row.expires_at && Date.parse(row.expires_at) > now ? "approved" : "expired";
  return now - Date.parse(row.created_at) > CONTROL_PENDING_HOURS * 3_600_000 ? "expired" : "pending";
}

export function controlRateLimited(createdAt: string[], now = Date.now()) {
  const within = (ms: number) => createdAt.filter((ts) => now - Date.parse(ts) < ms).length;
  return within(3_600_000) >= CONTROL_MAX_REQUESTS_PER_HOUR || within(86_400_000) >= CONTROL_MAX_REQUESTS_PER_DAY;
}

/** Svenska mobilnummer sparas i internationellt format; tomt värde betyder att inget nummer är angivet. */
export function normalizeControlPhone(input: string): { ok: true; value: string | null } | { ok: false; error: string } {
  const raw = input.replace(/[\s()-]/g, "");
  if (!raw) return { ok: true, value: null };
  const value = raw.startsWith("00") ? `+${raw.slice(2)}` : raw.startsWith("0") ? `+46${raw.slice(1)}` : raw;
  if (!/^\+[1-9][0-9]{7,14}$/.test(value)) return { ok: false, error: "Ange ett mobilnummer, t.ex. 070-123 45 67" };
  return { ok: true, value };
}

export function controlSmsBody(input: { projectName: string; address?: string | null; link: string }) {
  const place = [input.projectName, input.address].filter(Boolean).join(", ");
  return `Hej! Skatteverket är på kontrollbesök på ${place} och begär att få se personalliggaren. Lås upp här: ${input.link}`;
}

/** Öppnar meddelandeappen i den egna mobilen med mottagare och text ifyllda (fungerar på både iPhone och Android). */
export function controlSmsHref(phone: string, body: string) {
  return `sms:${phone}?&body=${encodeURIComponent(body)}`;
}

export function controlStateLabel(state: ControlState) {
  return state === "approved" ? "Upplåst" : state === "denied" ? "Nekad" : state === "expired" ? "Avslutad" : "Väntar på svar";
}
