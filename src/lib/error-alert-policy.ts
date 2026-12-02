/**
 * Decides which logged errors are serious enough to email the owner about.
 * Browser-safe and pure so the rules can be tested without a database.
 */
import { isHarmlessError, type ErrorLogInput } from "./error-log-policy";

export type AlertInput = ErrorLogInput & {
  path?: string | null;
  user_id?: string | null;
  user_email?: string | null;
};

export type CriticalAlert = {
  /** Rule that fired; part of the once-per-day fingerprint. */
  key: string;
  title: string;
  why: string;
  how: string;
};

/** Distinct visitors hitting the same error page within the hour before it counts as widespread. */
export const WIDESPREAD_VISITORS = 5;
export const ERROR_LOG_URL = "https://byggliggaren.com/admin/errors";

const CRASH_SOURCES = new Set(["router.onCatch", "route.errorComponent"]);

// Recoverable rendering mismatches: React repairs the page itself, nothing breaks for the visitor.
const RECOVERABLE_RENDER =
  /Minified React error #(418|419|421|422|423|425|520)\b|A tree hydrated but|Hydration failed|hydrat/i;

const DATA_FAILURE =
  /permission denied|row-level security|violates (row-level|not-null|check|foreign key|unique)|Server function info not found|relation "[^"]+" does not exist|column "?[\w.]+"? does not exist|could not find the (table|function|column)/i;

export function isCrashSource(source?: string | null): boolean {
  return CRASH_SOURCES.has(source ?? "");
}

export function classifyCriticalError(
  row: AlertInput,
  context: { distinctVisitors?: number } = {},
): CriticalAlert | null {
  const message = (row.message ?? "").trim();
  if (!message || isHarmlessError(row)) return null;
  const source = row.source ?? "";
  const path = row.path ?? "";

  if (source.startsWith("stripe.") || source.startsWith("payment")) {
    return {
      key: "payment",
      title: "En betalning kunde inte genomföras",
      why: "En kund försökte betala eller aktivera men stoppades. Varje sådant stopp är en förlorad eller försenad intäkt, och kunden kan ge upp.",
      how: "Kontrollera i Stripe om betalningen gick igenom ändå. Om inte: kontakta kunden och be Lovable åtgärda felet med texten längst ner.",
    };
  }

  if (RECOVERABLE_RENDER.test(message)) return null;

  if (DATA_FAILURE.test(message)) {
    return {
      key: "data",
      title: "Uppgifter kunde inte sparas eller läsas",
      why: "Systemet nekade eller misslyckades med att spara eller hämta uppgifter. Det kan betyda att incheckningar, projekt eller dokument inte sparas som de ska.",
      how: "Bör åtgärdas samma dag. Be Lovable åtgärda felet med texten längst ner och kontrollera att den drabbade kundens uppgifter finns kvar.",
    };
  }

  if (!isCrashSource(source)) return null;

  if (path.startsWith("/checkin")) {
    return {
      key: "checkin",
      title: "Incheckningen kraschade",
      why: "En person som skulle checka in eller ut fick en felsida. Då saknas den stämplingen i personalliggaren, vilket kunden ansvarar för vid en kontroll.",
      how: "Bör åtgärdas direkt. Testa projektets QR-kod själv och be Lovable åtgärda felet med texten längst ner.",
    };
  }
  if (/^\/projects\/[^/]+\/dagbok/.test(path)) {
    return {
      key: "diary",
      title: "Entreprenaddagboken kraschade",
      why: "En kund som betalar för tillägget kunde inte öppna eller spara sin dagbok.",
      how: "Bör åtgärdas samma dag. Be Lovable åtgärda felet med texten längst ner.",
    };
  }
  if (path.startsWith("/projects") || path === "/projekt") {
    return {
      key: "project",
      title: "En projektsida kraschade",
      why: "En kund kunde inte använda sitt projekt – till exempel skapa projekt, se närvaro eller hantera personal.",
      how: "Bör åtgärdas samma dag. Be Lovable åtgärda felet med texten längst ner.",
    };
  }
  if (row.user_id) {
    return {
      key: "signed-in",
      title: "En inloggad kund fick en felsida",
      why: "En inloggad användare blev stoppad mitt i sitt arbete och såg en felsida i stället för appen.",
      how: "Bör åtgärdas inom ett par dagar. Be Lovable åtgärda felet med texten längst ner.",
    };
  }
  if ((context.distinctVisitors ?? 0) >= WIDESPREAD_VISITORS) {
    return {
      key: "widespread",
      title: "Många besökare får en felsida",
      why: `Minst ${WIDESPREAD_VISITORS} olika besökare har fått samma felsida den senaste timmen. Det kostar besök, registreringar och annonspengar så länge det pågår.`,
      how: "Bör åtgärdas direkt. Öppna sidan själv och be Lovable åtgärda felet med texten längst ner.",
    };
  }
  return null;
}

/** Same error type gives the same fingerprint even when ids, numbers or build hashes differ. */
export function alertFingerprint(alert: CriticalAlert, row: AlertInput): string {
  const normalized = (row.message ?? "")
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, "url")
    .replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/g, "id")
    .replace(/\b[a-z]*\d[\w-]*\b/g, "n")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160);
  return `${alert.key}|${normalized}`;
}

export function stockholmDay(date: Date): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(date);
}

export function stockholmTime(date: Date): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Stockholm",
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export function errorAlertSubject(title?: string | null): string {
  return `Byggliggaren – Åtgärd krävs: ${title || "Kritiskt fel"}`;
}

/** Ready-made text the owner can paste to Lovable to get the error fixed. */
export function fixPrompt(row: AlertInput): string {
  return [
    `Åtgärda detta fel från felloggen: "${(row.message ?? "").slice(0, 300)}"`,
    row.path ? `Sida: ${row.path}` : null,
    row.source ? `Källa: ${row.source}` : null,
    row.reason ? `Detalj: ${row.reason.slice(0, 200)}` : null,
  ].filter(Boolean).join("\n");
}
