/** Browser-safe helpers for the SCB restaurant register (Restaurangboken leads). */
export const SCB_SNI_CODES = {
  "56110": "Restaurang",
  "56120": "Mobil restaurang",
  "56300": "Bar",
} as const;
export type ScbSni = keyof typeof SCB_SNI_CODES;

export const SCB_STATUSES = ["ny", "kontaktad", "registrerad", "ej_intressant"] as const;
export type ScbStatus = (typeof SCB_STATUSES)[number];
export const SCB_STATUS_LABELS: Record<ScbStatus, string> = {
  ny: "Ny",
  kontaktad: "Kontaktad",
  registrerad: "Registrerad",
  ej_intressant: "Ej intressant",
};

const clean = (v: unknown) => {
  const s = typeof v === "string" ? v.trim() : "";
  return s.length ? s : null;
};

export type ScbAe = {
  cfarNr: number;
  peOrgNr?: string;
  ben?: string;
  primarNaringsgren?: { naringsgren?: string };
  belagenhetsadress?: { kommun?: string; lan?: string; bGatuAdress?: string; bPostNr?: string; bPostOrt?: string };
  postAdress?: { gatuAdress?: string; postNr?: string; postOrt?: string };
  aeStat?: string | number;
  anstKl?: string | number;
  reklamSparrTyp?: number;
  telefonSparrTyp?: number;
  epostSparrTyp?: number;
};

/** Maps an SCB workplace to a stored row; returns null for workplaces that are not active. */
export function aeToRow(ae: ScbAe, companyNames: Map<string, string>) {
  if (String(ae.aeStat ?? "") !== "1" || !ae.cfarNr) return null;
  const b = ae.belagenhetsadress ?? {};
  const p = ae.postAdress ?? {};
  const org = clean(ae.peOrgNr);
  return {
    cfar_nr: ae.cfarNr,
    pe_org_nr: org,
    name: clean(ae.ben),
    company_name: org ? companyNames.get(org) ?? null : null,
    sni: clean(ae.primarNaringsgren?.naringsgren),
    street: clean(b.bGatuAdress) ?? clean(p.gatuAdress),
    post_nr: clean(b.bPostNr) ?? clean(p.postNr),
    city: clean(b.bPostOrt) ?? clean(p.postOrt),
    kommun: clean(b.kommun),
    lan: clean(b.lan),
    employees_class: ae.anstKl == null ? null : String(ae.anstKl),
    // SCB code 2 = has opted out (reklam/telefon/e-post).
    ad_blocked: ae.reklamSparrTyp === 2,
    phone_blocked: ae.telefonSparrTyp === 2,
    email_blocked: ae.epostSparrTyp === 2,
  };
}

/** Swedish org.nr display: SCB peOrgNr has a 2-digit prefix (16 = company). */
export function formatOrgNr(peOrgNr: string | null) {
  if (!peOrgNr) return "";
  const d = peOrgNr.replace(/\D/g, "").slice(-10);
  return d.length === 10 ? `${d.slice(0, 6)}-${d.slice(6)}` : peOrgNr;
}
