// Browser-safe interpretation of SCB:s företagsregister (AFR) status codes for companies on a project.
// Source: SCB "Variabelbeskrivning API, SCB:s allmänna företagsregister AFR" (FSkattStat, FtgStat, BolStat, ArbGivStat, MomsStat).

export type RegistryStatus = "clear" | "warning" | "not_found" | "not_checkable" | "error";

export type RegistryCheck = {
  company_id: string;
  status: RegistryStatus;
  registered_name: string | null;
  warnings: string[];
  notes: string[];
  checked_at: string;
  company_name?: string | null;
};

/** Checks older than this are refreshed automatically when the project's companies are viewed. */
export const REGISTRY_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export type CompanySuggestion = { name: string; city: string; orgNr: string };

/** Project suggestions contain company identifiers only, never sole-trader personal numbers. */
export function companySuggestions(input: unknown): CompanySuggestion[] {
  if (!input || typeof input !== "object" || !("jes" in input) || !Array.isArray(input.jes)) return [];
  const seen = new Set<string>();
  const results: CompanySuggestion[] = [];
  for (const row of input.jes) {
    if (!row || typeof row !== "object") continue;
    const raw = typeof row.orgNr === "string" ? row.orgNr : typeof row.peOrgNr === "string" ? row.peOrgNr : "";
    const pe = toPeOrgNr(raw);
    const name = typeof row.namn === "string" ? row.namn.trim() : "";
    if (!pe?.startsWith("16") || !name || seen.has(pe)) continue;
    const address = row.postAdress;
    const city = address && typeof address === "object" && typeof address.postOrt === "string" ? address.postOrt.trim() : "";
    const ten = pe.slice(-10);
    results.push({ name, city, orgNr: `${ten.slice(0, 6)}-${ten.slice(6)}` });
    seen.add(pe);
    if (results.length === 15) break;
  }
  return results;
}

/** Only a user-edited org.nr may replace a saved name; a manual name edit always wins over a pending lookup. */
export function companyNameFromLookup({ currentName, registeredName, autoFilledName, replaceSavedName, manuallyEdited }: {
  currentName: string;
  registeredName: string;
  autoFilledName: string | null;
  replaceSavedName: boolean;
  manuallyEdited: boolean;
}) {
  if (manuallyEdited) return currentName;
  return !currentName.trim() || currentName === autoFilledName || replaceSavedName ? registeredName : currentName;
}

function luhnOk(ten: string) {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    let n = Number(ten[i]) * (i % 2 === 0 ? 2 : 1);
    if (n > 9) n -= 9;
    sum += n;
  }
  return sum % 10 === 0;
}

/**
 * Converts a Swedish org.nr or personnummer (enskild firma) to SCB's 12-digit PeOrgNr.
 * Returns null for foreign or malformed numbers, which cannot be looked up.
 */
export function toPeOrgNr(input: string | null | undefined, now = new Date()): string | null {
  const raw = (input ?? "").trim();
  if (!raw) return null;
  if (/[A-Za-z]/.test(raw)) return null;
  const d = raw.replace(/\D/g, "");
  let prefix: string;
  let ten: string;
  if (d.length === 12) {
    prefix = d.slice(0, 2);
    ten = d.slice(2);
    if (!["16", "18", "19", "20"].includes(prefix)) return null;
  } else if (d.length === 10) {
    ten = d;
    if (Number(d[2]) >= 2) prefix = "16"; // organisationsnummer: "månad" ≥ 20
    else {
      const yy = Number(d.slice(0, 2));
      const cur = now.getFullYear() % 100;
      prefix = raw.includes("+") || yy > cur ? "19" : "20";
    }
  } else return null;
  if (!luhnOk(ten)) return null;
  return prefix + ten;
}

const BOLSTAT_WARNINGS: Record<string, string> = {
  "11": "Ackordsförhandling inledd",
  "20": "Konkurs inledd",
  "21": "Konkurs avslutad",
  "22": "Konkurs avslutad",
  "31": "Likvidation avslutad",
  "32": "Likvidation beslutad",
  "33": "Likvidation pågår",
  "36": "Avfört hos Bolagsverket",
  "37": "Avfört hos Bolagsverket",
  "41": "Upplöst genom fusion",
  "50": "Avfört hos Bolagsverket",
  "51": "Avfört hos Bolagsverket",
  "52": "Avregistrerat hos Bolagsverket",
  "53": "Avregistrerat hos Bolagsverket",
  "54": "Avfört hos Bolagsverket",
  "60": "Avfört hos Bolagsverket",
  "61": "Avfört, verksamheten har upphört",
  "62": "Avfört hos Bolagsverket",
  "63": "Avfört hos Bolagsverket",
  "64": "Avfört, årsredovisning saknas",
  "70": "Avfört hos Bolagsverket",
  "71": "Avfört hos Bolagsverket",
  "73": "Avfört hos Bolagsverket",
  "74": "Avfört hos Bolagsverket",
  "77": "Avregistrerat hos Bolagsverket",
  "80": "Företagsrekonstruktion inledd",
  "85": "Resolution inledd",
  "91": "Upplöst genom delning",
};
const BOLSTAT_NOTES: Record<string, string> = {
  "40": "Fusion inledd",
  "45": "Fusion tillåten",
  "49": "Fusion pågår",
  "75": "Beslut om ombildning",
  "76": "Tillstånd till ombildning",
  "90": "Delning pågår",
  "99": "Övertagande av annat bolag pågår",
};

type ScbJe = { namn?: string; fSkattStat?: string; ftgStat?: string; bolStat?: string; arbGivStat?: string; momsStat?: string };

/** Turns an SCB juridisk enhet into neutral facts: warnings need attention, notes are informational. */
export function interpretRegistry(je: ScbJe) {
  const s = (v: unknown) => (v == null ? "" : String(v).trim());
  const f = s(je.fSkattStat), ftg = s(je.ftgStat), bol = s(je.bolStat), ag = s(je.arbGivStat), moms = s(je.momsStat);
  const warnings: string[] = [];
  const notes: string[] = [];
  if (f === "9") warnings.push("Avregistrerat för F-skatt");
  else if (f === "0") warnings.push("Inte registrerat för F-skatt");
  if (ftg === "9") warnings.push("Inte längre verksamt enligt företagsregistret");
  else if (ftg === "0") warnings.push("Har aldrig varit verksamt enligt företagsregistret");
  if (BOLSTAT_WARNINGS[bol]) warnings.push(BOLSTAT_WARNINGS[bol]);
  else if (BOLSTAT_NOTES[bol]) notes.push(BOLSTAT_NOTES[bol]);
  if (ag === "9") warnings.push("Avregistrerat som arbetsgivare");
  else if (ag === "0") notes.push("Inte registrerat som arbetsgivare (krävs om företaget har anställda)");
  if (moms === "9") notes.push("Avregistrerat för moms");
  const label = (v: string, map: Record<string, string>) => map[v] ?? (v || null);
  return {
    status: (warnings.length ? "warning" : "clear") as RegistryStatus,
    registered_name: s(je.namn) || null,
    f_skatt: label(f, { "0": "Aldrig registrerad", "1": "Registrerad", "9": "Avregistrerad" }),
    company_status: label(ftg, { "0": "Aldrig verksam", "1": "Verksam", "9": "Ej verksam" }),
    bolagsverket_status: bol === "0" ? "Normalläge" : BOLSTAT_WARNINGS[bol] ?? BOLSTAT_NOTES[bol] ?? (bol || null),
    employer_status: label(ag, { "0": "Aldrig registrerad", "1": "Registrerad", "2": "Registrerad", "3": "Registrerad", "4": "Registrerad", "9": "Avregistrerad" }),
    vat_status: label(moms, { "0": "Aldrig registrerad", "1": "Registrerad", "3": "Registrerad", "9": "Avregistrerad" }),
    warnings,
    notes,
  };
}

/** Short neutral label for a company row; never phrased as an approval. */
export function registrySummary(check: Pick<RegistryCheck, "status" | "warnings"> | undefined | null): { text: string; tone: "muted" | "warning" } {
  if (!check) return { text: "Kontrolleras…", tone: "muted" };
  switch (check.status) {
    case "warning": return { text: check.warnings.join(" · "), tone: "warning" };
    case "clear": return { text: "F-skatt registrerad · inga anmärkningar i registret", tone: "muted" };
    case "not_found": return { text: "Hittades inte i företagsregistret – kontrollera org.nr", tone: "warning" };
    case "not_checkable": return { text: "Kan inte kontrolleras automatiskt (utländskt eller ogiltigt nummer)", tone: "muted" };
    default: return { text: "Kontrollen kunde inte genomföras just nu", tone: "muted" };
  }
}
