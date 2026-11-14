/** Browser-safe helpers for the personal Restaurangboken start link (/start?t=...). */
import { formatOrgNr, niceCase } from "./scb-restaurants";

export const INVITE_TOKEN_RE = /^[0-9a-f]{32}$/;
export const INVITE_STORAGE_KEY = "rb-start-invite";
export const INVITE_MAX_AGE_DAYS = 30;

export type ScbInviteRow = {
  name: string | null;
  company_name: string | null;
  street: string | null;
  post_nr: string | null;
  city: string | null;
  pe_org_nr: string | null;
  email: string | null;
};

export type InvitePrefill = {
  token: string;
  name: string;
  address: string;
  city: string;
  company: string;
  orgNr: string;
  savedAt: number;
};

const titleCity = (c: string | null) => {
  const s = (c ?? "").trim().toLowerCase();
  return s.replace(/(^|[\s-])(\p{L})/gu, (_m, p: string, l: string) => p + l.toUpperCase());
};

/** Maps the SCB row to the fields of the "Ny verksamhet" form. */
export function invitePrefill(token: string, r: ScbInviteRow, now = Date.now()): InvitePrefill {
  return {
    token,
    name: niceCase(r.name || r.company_name),
    address: niceCase(r.street),
    city: titleCity(r.city),
    company: niceCase(r.company_name),
    orgNr: formatOrgNr(r.pe_org_nr),
    savedAt: now,
  };
}

/** Returns a stored prefill only if it is well-formed and younger than INVITE_MAX_AGE_DAYS. */
export function parseStoredPrefill(raw: string | null, now = Date.now()): InvitePrefill | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as InvitePrefill;
    if (!p || !INVITE_TOKEN_RE.test(p.token) || typeof p.name !== "string" || typeof p.savedAt !== "number") return null;
    if (now - p.savedAt > INVITE_MAX_AGE_DAYS * 86400000) return null;
    return p;
  } catch {
    return null;
  }
}

export function savePrefill(p: InvitePrefill) {
  try { window.localStorage.setItem(INVITE_STORAGE_KEY, JSON.stringify(p)); } catch { /* ignore */ }
}
export function readPrefill(): InvitePrefill | null {
  try { return parseStoredPrefill(window.localStorage.getItem(INVITE_STORAGE_KEY)); } catch { return null; }
}
export function clearPrefill() {
  try { window.localStorage.removeItem(INVITE_STORAGE_KEY); } catch { /* ignore */ }
}
