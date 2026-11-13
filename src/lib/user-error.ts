// Översätter tekniska felmeddelanden (databas, inloggning, nätverk) till svenska
// som vanliga användare förstår. Svenska meddelanden som appen själv skriver
// släpps igenom oförändrade.

const GENERIC = "Något gick fel. Försök igen om en stund – kvarstår problemet, kontakta oss så hjälper vi dig.";

type Rule = { test: RegExp; message: (m: RegExpMatchArray) => string };

const RULES: Rule[] = [
  { test: /only request this after (\d+) seconds?/i, message: (m) => `Vänta ${m[1]} sekunder innan du begär en ny inloggningslänk.` },
  { test: /email rate limit|over_email_send_rate_limit|too many requests|rate limit/i, message: () => "För många försök på kort tid. Vänta några minuter och försök igen." },
  { test: /invalid format|unable to validate email|email address .* is invalid|invalid email/i, message: () => "Kontrollera att e-postadressen är rätt skriven." },
  { test: /signups not allowed|email logins are disabled/i, message: () => "Det går inte att logga in med e-post just nu. Prova att logga in med Google." },
  { test: /jwt expired|invalid jwt|refresh token|session (?:not found|expired)|auth session missing|not authenticated|unauthorized/i, message: () => "Du har blivit utloggad. Logga in igen och försök på nytt." },
  { test: /row-level security|permission denied|not authorized|forbidden/i, message: () => "Du har inte behörighet att göra detta. Kontrollera att du är inloggad med rätt konto." },
  { test: /duplicate key value|already exists|unique constraint/i, message: () => "Uppgiften finns redan registrerad." },
  { test: /violates check constraint|violates not-null|null value in column|invalid input syntax|value too long/i, message: () => "Några uppgifter kunde inte sparas. Kontrollera fälten och försök igen." },
  { test: /violates foreign key/i, message: () => "Det du försöker ändra hänger ihop med något som har tagits bort. Ladda om sidan och försök igen." },
  { test: /failed to fetch|networkerror|load failed|network request failed|fetch failed|timeout|timed out/i, message: () => "Ingen kontakt med servern. Kontrollera internetanslutningen och försök igen." },
];

const ENGLISH_TECH = /\b(?:error|failed|invalid|relation|column|constraint|function|undefined|null|cannot|could not|unexpected|status|request|response|exception|not found|internal server)\b/i;
const SWEDISH = /[åäöÅÄÖ]|\b(?:och|inte|att|för|kunde|du|ditt|din|saknas|finns)\b/i;

function mapTechnical(text: string): string | null {
  for (const r of RULES) {
    const m = text.match(r.test);
    if (m) return r.message(m);
  }
  if (ENGLISH_TECH.test(text) && !SWEDISH.test(text)) return GENERIC;
  return null;
}

export function userErrorMessage(input: unknown): string {
  const raw = typeof input === "string"
    ? input
    : input && typeof input === "object" && "message" in input
      ? String((input as { message: unknown }).message ?? "")
      : "";
  const text = raw.trim();
  if (!text) return GENERIC;
  // "Kunde inte X: <tekniskt fel>" → behåll den svenska början.
  const split = text.indexOf(": ");
  if (split > 0) {
    const head = text.slice(0, split);
    const tail = text.slice(split + 2);
    if (SWEDISH.test(head) && !mapTechnical(head)) {
      const mapped = mapTechnical(tail);
      if (mapped) return `${head.replace(/[.!]$/, "")}. ${mapped}`;
    }
  }
  return mapTechnical(text) ?? text;
}
