/** Browser-safe helpers for the personal Restaurangboken start link (/start?t=...). */
import { formatOrgNr, niceCase } from "./scb-restaurants";

export const INVITE_TOKEN_RE = /^[0-9a-f]{32}$/;
export const INVITE_STORAGE_KEY = "rb-start-invite";
export const INVITE_MAX_AGE_DAYS = 30;
/** Byggliggaren: personlig startlänk för nya verkstäder (/verkstad-start?t=...). */
export const WORKSHOP_STORAGE_KEY = "bl-verkstad-invite";
/** Byggliggaren: personlig startlänk för byggherrar med nytt bygglov (/bygglov-start?t=...). */
export const PERMIT_STORAGE_KEY = "bl-bygglov-invite";
/** Byggliggaren: personlig startlänk för vinnare av offentliga byggupphandlingar (/upphandling-start?t=...). */
export const TENDER_STORAGE_KEY = "bl-upphandling-invite";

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
  /** Bara bygglovs- och upphandlingslänkar: byggherren fylls i på projektet. */
  byggherre?: string;
  /** Bara upphandlingslänkar: vinnaren blir huvudentreprenör (med orgNr). */
  huvudentreprenor?: string;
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
    // Äldre sparade länkar kan innehålla personnummer (enskild firma) – visa aldrig det.
    return { ...p, orgNr: formatOrgNr(typeof p.orgNr === "string" ? p.orgNr : "") };
  } catch {
    return null;
  }
}

export function savePrefill(p: InvitePrefill, key = INVITE_STORAGE_KEY) {
  try { window.localStorage.setItem(key, JSON.stringify(p)); } catch { /* ignore */ }
}
export function readPrefill(key = INVITE_STORAGE_KEY): InvitePrefill | null {
  try { return parseStoredPrefill(window.localStorage.getItem(key)); } catch { return null; }
}
export function clearPrefill(key = INVITE_STORAGE_KEY) {
  try { window.localStorage.removeItem(key); } catch { /* ignore */ }
}

export type PermitInviteRow = { fastighet: string; kommun: string; owner_name: string | null; org_nr: string | null; email: string | null };
/** Bygglov → "Nytt projekt": fastighetsbeteckningen blir projektnamn, bolaget byggherre. */
export function permitPrefill(token: string, r: PermitInviteRow, now = Date.now()): InvitePrefill {
  const company = niceCase(r.owner_name);
  return {
    token,
    name: niceCase(r.fastighet),
    address: "",
    city: r.kommun,
    company,
    byggherre: company,
    orgNr: formatOrgNr(r.org_nr),
    savedAt: now,
  };
}

export type TenderInviteRow = { title: string; city: string | null; buyer: string | null; name: string; org_nr: string | null; email: string | null };
/** Upphandling → "Nytt projekt": kontraktets titel blir projektnamn, vinnaren huvudentreprenör, beställaren byggherre. */
export function tenderPrefill(token: string, r: TenderInviteRow, now = Date.now()): InvitePrefill {
  const company = r.name.trim();
  return {
    token,
    name: r.title.trim(),
    address: "",
    city: titleCity(r.city),
    company,
    huvudentreprenor: company,
    byggherre: (r.buyer ?? "").trim(),
    orgNr: formatOrgNr(r.org_nr),
    savedAt: now,
  };
}
