import { ID_SYSTEM_FALSE_CLAIM } from "./construction-editorial-policy";
/**
 * Brand/claim risk scanner for live public pages. Brand names here are internal
 * matching data only and are never rendered as public copy.
 */
import { MANUAL_PAGES } from "./manual-text.server";
export type RiskSite = "byggliggaren" | "pizzaregistret" | "restaurangboken" | "entreprenadkoll";
export type RiskSeverity = "red" | "yellow" | "green";
export type RiskCategory = "brands" | "id06" | "claims" | "privacy";
export type RiskFinding = {
  category: RiskCategory;
  severity: RiskSeverity;
  rule: string;
  label: string;
  match: string;
  snippet: string;
  advice: string;
  count: number;
};
export type RiskPage = { path: string; status: number; error?: string; findings: RiskFinding[] };

/** Registered people/customers from the database; demo data owned by admins is excluded by the loader. */
export type PrivacyIndex = { names: Set<string>; companies: Set<string>; emails: Set<string>; phones: Set<string>; orgNrs: Set<string>; maxWords: number };

export const RISK_ORIGINS: Record<RiskSite, string> = {
  byggliggaren: "https://byggliggaren.com",
  pizzaregistret: "https://pizzaregistret.se",
  restaurangboken: "https://restaurangboken.se",
  entreprenadkoll: "https://entreprenadkoll.se",
};

const L = String.raw`[\p{L}\d]`;
const word = (s: string) => String.raw`(?<!${L})(?:${s})(?!${L})`;
const SEP = String.raw`[\s.\-]*`;
const NEGATION = /(?<![\p{L}])(?:inte|ej|inga|ingen|aldrig|varken)\s+(?:\p{L}+\s+){0,3}$/iu;

const COMPETITORS: { name: string; re: string }[] = [
  { name: "Infobric", re: `info${SEP}bri(?:c|ck|k)` },
  { name: "Smartdok", re: `smart${SEP}dok` },
  { name: "Personalkollen", re: "personalkollen" },
  { name: "Nuba", re: "nuba" },
  { name: "Chronox", re: "chronox" },
  { name: "Timekeeper", re: "timekeeper" },
  { name: "Bygglet", re: "bygglet" },
  { name: "Next Project", re: `next${SEP}project` },
  { name: "Fieldly", re: "fieldly" },
  { name: "Flowa", re: "flowa" },
  { name: "Hantverksdata", re: "hantverksdata" },
  { name: "Entre Office", re: `entre${SEP}office` },
  { name: "Struqtur", re: "struqtur" },
  { name: "Byggsamordnaren", re: "byggsamordnaren" },
  { name: "Workbuster", re: "workbuster" },
  { name: "Quinyx", re: "quinyx" },
  { name: "Tidomat", re: "tidomat" },
  { name: "Msite", re: "msite" },
  { name: "eLiggare", re: `e${SEP}liggare\\.se` },
  { name: "Caspeco", re: "caspeco" },
  { name: "Planday", re: "planday" },
  { name: "Tamigo", re: "tamigo" },
];
const PARTNERS: { name: string; re: string; note: string }[] = [
  { name: "Fortnox", re: "fortnox", note: "Integrationspartner." },
  { name: "Bokio", re: "bokio", note: "Integrationspartner." },
  { name: "Spiris", re: "spiris", note: "Integrationspartner." },
  { name: "Stripe", re: "stripe", note: "Betalleverantör." },
  { name: "Klarna", re: "klarna", note: "Betalsätt." },
  { name: "Google", re: "google(?:\\s+play)?", note: "Plattform/inloggning." },
  { name: "Apple", re: "apple|app\\s+store|iphone|ios", note: "Plattform." },
  { name: "Android", re: "android", note: "Plattform." },
  { name: "BankID", re: `bank${SEP}id`, note: "Plattform." },
  { name: "Swish", re: "swish", note: "Betalsätt." },
  { name: "Microsoft", re: "microsoft|teams", note: "Plattform." },
];
const SISTER: Record<RiskSite, { name: string; re: string }[]> = {
  entreprenadkoll: [{ name: "Byggliggaren", re: "byggliggaren" }, { name: "Restaurangboken", re: "restaurangboken" }],
  byggliggaren: [{ name: "Pizzaregistret", re: "pizz(?:eri)?aregistret" }, { name: "Restaurangboken", re: "restaurangboken" }],
  pizzaregistret: [{ name: "Byggliggaren", re: "byggliggaren" }, { name: "Restaurangboken", re: "restaurangboken" }],
  restaurangboken: [{ name: "Byggliggaren", re: "byggliggaren" }, { name: "Pizzaregistret", re: "pizz(?:eri)?aregistret" }],
};

const ALLOWED_PRICES: Record<RiskSite, string[]> = {
  byggliggaren: ["299", "373,75", "229", "286,25", "149", "186,25"],
  pizzaregistret: ["299", "373,75"],
  restaurangboken: ["849", "1061,25"],
  entreprenadkoll: ["329", "411,25"],
};

const ID = String.raw`id[\s\-]?0?6`;
const ID_RE = new RegExp(word(ID), "giu");
const ID_MARKETING = new RegExp(
  String.raw`(?:utan|ingen|inget|inga|slipp(?:er|a)?|ersätt(?:er|a)?|istället för|alternativ(?:et)? till|billigare än|byt(?:a)? (?:ut|från)|krångliga|dyra|onödiga?)[^.!?\n]{0,40}$`,
  "iu",
);
const ID_MARKETING_AFTER = /^[\s-]*(?:tvång|krångel|fritt|fri)(?![\p{L}\d])|^[^.!?\n]{0,40}(?:onödig|dyrt|krångligt|behövs inte|slipper)/iu;
const ID_AFFILIATION_AFTER = /^[\s-]*(?:godkänd|godkänt|certifierad|ansluten|kompatibel|partner|integrerad|samarbete)/iu;
const ID_AFFILIATION_BEFORE = /(?:godkänd|certifierad|ansluten|partner|samarbete)\s+(?:av|hos|till|med)\s+$/iu;
const ID_LEGAL = /(?:lagkrav|krav|måste|obligatorisk|behöver inte|frivillig)/iu;

const NEG_ADJ = String.raw`(?:dyra|dyrare|krångliga|krångligare|sämre|dåliga|omoderna|föråldrade|oseriösa|värdelösa|bluff\w*)`;
const OTHERS = String.raw`(?:andra|övriga|konkurrerande|konkurrenternas|många)\s+(?:system|leverantörer|aktörer|appar|tjänster|lösningar|personalliggare)`;
/** Negative comparisons with other providers – never allowed on any of our sites or in ads. */
export const DISPARAGE_RE = new RegExp(
  String.raw`(?<![\p{L}])(?:${OTHERS}\s+(?:är|blir|kostar|känns)\s+(?:\p{L}+\s+){0,2}${NEG_ADJ}|(?:sämre|dyrare|krångligare|långsammare)\s+än\s+(?:andra|övriga|konkurrent\w*)|till\s+skillnad\s+från\s+(?:andra|övriga|konkurrent\w*)|konkurrent(?:en|er|erna|ernas)?|${NEG_ADJ}\s+${OTHERS})(?![\p{L}])`,
  "giu",
);

type ClaimRule = { rule: string; re: RegExp; severity: RiskSeverity; label: string; advice: string; negatable?: boolean; sites?: RiskSite[]; ownSubject?: boolean };
const NEGATION_INSIDE = /(?<![\p{L}])(?:inte|ej|inga|ingen|aldrig)(?![\p{L}])/iu;
const NEGATION_AFTER = /^\s*(?:\p{L}+\s+){0,1}(?:inte|ej|inga|ingen|aldrig)(?![\p{L}])/iu;
const OWN_SUBJECT = /(?:vi|byggliggaren|pizzaregistret|restaurangboken|entreprenadkoll|appen|skanningen|tjänsten|systemet|vår(?:t|a)?\s+\p{L}+)\s+(?:\p{L}+\s+){0,3}$/iu;
const CLAIMS: ClaimRule[] = [
  { rule: "skv-approved", re: /godkän(?:d|t|da|ts)\s+(?:av|hos)\s+skatteverket|skatteverket[\s-]*godkän\w*|skatteverkets\s+godkännande|certifier\w*\s+(?:av|hos)\s+skatteverket|rekommender\w*\s+av\s+skatteverket|auktoriser\w*\s+av\s+skatteverket/giu,
    severity: "red", label: "Påstått godkännande från Skatteverket", advice: "Skatteverket godkänner inga system. Skriv \"möter Skatteverkets krav\".", negatable: true },
  { rule: "amv-approved", re: /godkän(?:d|t|da|ts)\s+(?:av|hos)\s+arbetsmiljöverket|arbetsmiljöverket[\s-]*godkän\w*|certifier\w*\s+(?:av|hos)\s+arbetsmiljöverket/giu,
    severity: "red", label: "Påstått godkännande från Arbetsmiljöverket", advice: "Arbetsmiljöverket godkänner inga verktyg. Skriv att tjänsten ger underlag som visar vem som tagit del av planen.", negatable: true },
  { rule: "inspection-promise", re: /ryggen\s+fri|klara[rt]?\s+(?:en\s+|varje\s+)?(?:inspektion|kontroll)(?:en)?\s+(?:från|av|hos)\s+arbetsmiljöverket|inga\s+anmärkningar\s+(?:från|av)\s+arbetsmiljöverket|tar\s+(?:över\s+)?(?:hela\s+)?arbetsmiljöansvaret/giu,
    severity: "red", label: "Löfte om arbetsmiljöutfall", advice: "Lova inget utfall vid inspektion. Beskriv underlaget: planen, godkännanden och rapporten. Ansvaret ligger hos byggherren och BAS-P/BAS-U." },
  { rule: "disparage", re: DISPARAGE_RE, severity: "red", label: "Negativt om andra aktörer",
    advice: "Jämför aldrig ned andra leverantörer eller system. Beskriv bara vad vår tjänst gör." },
  { rule: "old-afs", re: /AFS\s?1999:3/giu, severity: "red", label: "Upphävd föreskrift", advice: "AFS 1999:3 gäller inte längre. Hänvisa till AFS 2023:3." },
  { rule: "old-amount", re: /240[\s\u00a0]?400/gu, severity: "red", label: "Föråldrat belopp", advice: "Gränsen 2026 är 236 800 kr (4 prisbasbelopp)." },
  { rule: "id-verification", re: /(?:verifierar|kontrollerar|validerar|säkerställer|garanterar)[^.!?\n]{0,30}(?:identitet|legitimation|id-kort|äkthet|äkta)/giu,
    severity: "red", label: "Påstådd identitetskontroll", advice: "Skanningen är en inmatningshjälp och kontrollerar inte att legitimationen är äkta.", negatable: true, ownSubject: true },
  { rule: "market-superlative", re: /(?:sveriges|marknadens|branschens|världens)\s+(?:bästa|billigaste|enklaste|största|ledande|snabbaste|säkraste|första)/giu,
    severity: "red", label: "Marknadsranking", advice: "Ta bort rankningen eller ersätt med en saklig beskrivning som kan styrkas." },
  { rule: "absolute", re: /100\s?%\s?(?:säker|laglig|korrekt|godkänd|garanti)\w*|garanter\w*[^.!?\n]{0,40}(?:kontroll|skatteverket|böter|kontrollavgift|godkän)/giu,
    severity: "red", label: "Absolut löfte", advice: "Undvik garantier om utfall vid kontroll. Beskriv vad tjänsten gör." , negatable: true },
  { rule: "superlative", re: /(?:bäst|bästa|billigast|billigaste|ledande|marknadsledande|smidigaste|enklaste|snabbaste)[^.!?\n]{0,30}(?:personalliggare|tjänst|system|lösning|appen?|alternativ)/giu,
    severity: "yellow", label: "Superlativ om tjänsten", advice: "Kontrollera att påståendet kan styrkas, annars tona ned." },
  { rule: "only-one", re: /(?:den|det)\s+enda\s+(?:personalliggare|tjänst|system|lösning|leverantör|appen)/giu,
    severity: "yellow", label: "Ensamrättspåstående", advice: "Kontrollera att det stämmer, annars ta bort." },
  { rule: "all-requirements", re: /(?:uppfyller|möter|klarar)\s+alla\s+(?:krav|regler)/giu,
    severity: "yellow", label: "Absolut kravpåstående", advice: "Skriv hellre \"möter Skatteverkets krav på elektronisk personalliggare\"." },
  { rule: "free", re: /(?<![\p{L}\d])(?:helt\s+)?gratis(?![\p{L}\d])/giu, severity: "yellow", label: "Gratis-påstående", advice: "Kontrollera att erbjudandet gäller just nu och villkoren framgår.", sites: ["byggliggaren"] },
];
const PRICE_RE = /(\d{1,3}(?:[ \u00a0]\d{3})*(?:,\d{1,2})?)\s?kr(?:onor)?\s?(?:\/\s?mån(?:ad)?|per\s+månad|i\s+månaden|\/\s?månad)/giu;

export function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, "\"").replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(?:x([a-f\d]+)|(\d+));/gi, (_, hex, dec) => String.fromCodePoint(parseInt(hex ?? dec, hex ? 16 : 10)));
}

export function extractText(html: string): string {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const desc = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1]
    ?? html.match(/<meta[^>]+content=["']([^"']*)["'][^>]+name=["']description["']/i)?.[1] ?? "";
  const bodyStart = html.search(/<body[\s>]/i);
  const body = (bodyStart >= 0 ? html.slice(bodyStart) : html)
    .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<(?:br|\/p|\/li|\/h\d|\/div|\/td|\/tr)[^>]*>/gi, ". ")
    .replace(/<[^>]+>/g, " ");
  return decodeEntities(`${title}. ${desc}. ${body}`).replace(/[\u200b-\u200d\ufeff]/g, "").normalize("NFKC").replace(/\s+/g, " ").trim();
}

function phraseAt(text: string, index: number, length: number): string {
  let start = Math.max(0, index - 32);
  let end = Math.min(text.length, index + length + 22);
  if (start > 0) { const sp = text.indexOf(" ", start); if (sp >= 0 && sp < index) start = sp + 1; }
  if (end < text.length) { const sp = text.lastIndexOf(" ", end); if (sp > index + length) end = sp; }
  return text.slice(start, end).replace(/^[\s.,;:–-]+|[\s.,;:–-]+$/g, "");
}

function snippetAt(text: string, index: number, length: number): string {
  const start = Math.max(0, index - 90);
  const end = Math.min(text.length, index + length + 90);
  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
}

const OWN_EMAIL_DOMAINS = /@(?:[\w-]+\.)*(?:byggliggaren\.(?:com|eu|se)|pizz(?:eri)?aregistret\.se|restaurangboken\.se|personalloggen\.se|entreprenadkoll\.(?:se|eu|info)|example\.\w+|exempel\.se|foretag\.se|domain\.\w+)$/i;
const OWN_ORG_NR = new Set(["5595731869"]);
const PNR_RE = /(?<![\d\p{L}])((?:19|20)?\d{2})(\d{2})(\d{2})[-+ ]?(\d{4})(?![\d])/gu;
const MASKED_PNR_RE = /(?<!\d)\d{6,8}-?[•*xX]{4}(?![\p{L}\d])/gu;
const EMAIL_RE = /[\p{L}\d._%+-]+@[\p{L}\d-]+(?:\.[\p{L}\d-]+)*\.[a-z]{2,}/giu;
const PHONE_RE = /(?<![\d+])(?:\+46[\s-]?|0)7[02369](?:[\s-]?\d){7}(?![\d])/gu;
const WORD_RE = /\p{L}[\p{L}'’-]*/gu;

export const normalizeName = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim();
export const normalizePhone = (s: string) => { const d = s.replace(/\D/g, ""); return d.startsWith("46") ? `0${d.slice(2)}` : d; };

function luhn(digits: string): boolean {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) { let n = Number(digits[i]) * (i % 2 === 0 ? 2 : 1); if (n > 9) n -= 9; sum += n; }
  return sum % 10 === 0;
}
function looksFictional(d: string): boolean {
  const tail = d.slice(3);
  let up = 0, down = 0;
  for (let i = 1; i < tail.length; i++) { const diff = Number(tail[i]) - Number(tail[i - 1]); if (diff === 1 || diff === -9) up++; if (diff === -1 || diff === 9) down++; }
  return up >= tail.length - 2 || down >= tail.length - 2 || /^(\d)\1+$/.test(tail);
}

export function scanText(site: RiskSite, text: string, privacy?: PrivacyIndex): RiskFinding[] {
  const found = new Map<string, RiskFinding>();
  const add = (f: Omit<RiskFinding, "count" | "snippet">, index: number, length: number) => {
    const key = `${f.rule}|${f.match.toLowerCase().replace(/\s+/g, " ")}|${f.severity}`;
    const prev = found.get(key);
    if (prev) { prev.count++; return; }
    found.set(key, { ...f, snippet: snippetAt(text, index, length), count: 1 });
  };
  const run = (re: RegExp, fn: (m: RegExpMatchArray) => void) => { for (const m of text.matchAll(re)) fn(m); };

  for (const c of COMPETITORS) run(new RegExp(word(c.re), "giu"), (m) => add({
    category: "brands", severity: "red", rule: "competitor", label: `Konkurrent: ${c.name}`, match: m[0],
    advice: "Andra aktörers varumärken används aldrig i våra texter eller annonser (risk för varumärkesintrång). Ta bort omnämnandet.",
  }, m.index ?? 0, m[0].length));
  for (const s of SISTER[site]) run(new RegExp(word(s.re), "giu"), (m) => add({
    category: "brands", severity: "green", rule: "sister", label: `Eget systervarumärke: ${s.name}`, match: m[0],
    advice: "Eget varumärke (t.ex. i gemensam meny). Kontrollera att sajternas innehåll i övrigt hålls separat.",
  }, m.index ?? 0, m[0].length));
  for (const p of PARTNERS) run(new RegExp(word(p.re), "giu"), (m) => add({
    category: "brands", severity: "green", rule: "partner", label: `Partner/plattform: ${p.name}`, match: m[0], advice: `${p.note} Låg risk så länge omnämnandet är sakligt.`,
  }, m.index ?? 0, m[0].length));

  run(ID_RE, (m) => {
    const i = m.index ?? 0;
    const before = text.slice(Math.max(0, i - 60), i);
    const after = text.slice(i + m[0].length, i + m[0].length + 60);
    const sentence = text.slice(Math.max(0, text.lastIndexOf(".", i) + 1), (text.indexOf(".", i) + 1 || text.length));
    const base = { category: "id06" as const, match: phraseAt(text, i, m[0].length) };
    if (site !== "byggliggaren") return add({ ...base, severity: "red", rule: "id06-wrong-site", label: "ID06 nämns på fel sajt", advice: "ID06 hör enbart till bygg. Ta bort texten från den här sajten." }, i, m[0].length);
    if (ID_SYSTEM_FALSE_CLAIM.test(sentence)) return add({ ...base, severity: "red", rule: "id06-false-claim", label: "Felaktigt eller nedsättande om ID06", advice: "Ta bort påståendet. Säg aldrig att Byggliggaren ersätter eller slår ID06, att ID06 krånglar, eller antyd samarbete. Förklara sakligt att ID06 är ett separat legitimations- och behörighetssystem." }, i, m[0].length);
    if (ID_MARKETING.test(before) || ID_MARKETING_AFTER.test(after)) return add({ ...base, severity: "red", rule: "id06-marketing", label: "ID06 som säljargument", advice: "Använd inte ID06 som säljargument. Skriv t.ex. \"utan kortläsare\" eller förklara ID06 sakligt." }, i, m[0].length);
    if (ID_AFFILIATION_AFTER.test(after) || ID_AFFILIATION_BEFORE.test(before)) return add({ ...base, severity: "red", rule: "id06-affiliation", label: "Antydd koppling till ID06", advice: "Antyd inte samarbete, godkännande eller kompatibilitet med ID06 utan avtal." }, i, m[0].length);
    if (ID_LEGAL.test(sentence)) return add({ ...base, severity: "yellow", rule: "id06-legal", label: "ID06 och kravformulering", advice: "Kontrollera att uppgiften om krav/lag stämmer och är saklig." }, i, m[0].length);
    add({ ...base, match: m[0], severity: "green", rule: "id06-neutral", label: "Sakligt omnämnande av ID06", advice: "Neutralt omnämnande – låg risk." }, i, m[0].length);
  });

  for (const r of CLAIMS) {
    if (r.sites && !r.sites.includes(site)) continue;
    run(r.re, (m) => {
      const i = m.index ?? 0;
      const before = text.slice(Math.max(0, i - 40), i);
      const after = text.slice(i + m[0].length, i + m[0].length + 25);
      if (r.negatable && (NEGATION_INSIDE.test(m[0]) || NEGATION_AFTER.test(after))) {
        return add({ category: "claims", severity: "green", rule: r.rule, label: `${r.label} – nekande förbehåll`, match: m[0], advice: "Formuleringen förnekar påståendet och är troligen korrekt. Låg risk." }, i, m[0].length);
      }
      const negatedBefore = r.negatable && NEGATION.test(before);
      const otherSubject = r.ownSubject && !OWN_SUBJECT.test(before);
      const severity: RiskSeverity = negatedBefore || otherSubject ? "yellow" : r.severity;
      const label = negatedBefore ? `${r.label} (nekande form)` : otherSubject ? `${r.label} (oklart vem som avses)` : r.label;
      add({ category: "claims", severity, rule: r.rule, label, match: m[0], advice: r.advice }, i, m[0].length);
    });
  }
  run(PRICE_RE, (m) => {
    const value = m[1].replace(/[ \u00a0]/g, "");
    if (ALLOWED_PRICES[site].includes(value)) return;
    add({ category: "claims", severity: "yellow", rule: "price", label: "Pris som avviker från aktuell prislista", match: m[0], advice: `Aktuella priser: ${ALLOWED_PRICES[site].join(" / ")} kr/mån. Kontrollera beloppet.` }, m.index ?? 0, m[0].length);
  });

  // Personal data and customer exposure
  run(MASKED_PNR_RE, (m) => add({ category: "privacy", severity: "green", rule: "pnr-masked", label: "Maskerat personnummer", match: m[0], advice: "Maskerat – låg risk." }, m.index ?? 0, m[0].length));
  run(PNR_RE, (m) => {
    const yy = m[1].slice(-2), mm = Number(m[2]), dd = Number(m[3]);
    const ten = `${yy}${m[2]}${m[3]}${m[4]}`;
    if (mm >= 20 && luhn(ten)) {
      if (OWN_ORG_NR.has(ten)) return;
      const known = privacy?.orgNrs.has(ten);
      return add({ category: "privacy", severity: known ? "red" : "yellow", rule: known ? "orgnr-customer" : "orgnr", label: known ? "Registrerad kunds organisationsnummer" : "Organisationsnummer (inte vårt)", match: m[0],
        advice: known ? "Ta bort – numret tillhör ett företag registrerat i tjänsten." : "Kontrollera att numret inte tillhör en kund." }, m.index ?? 0, m[0].length);
    }
    const validDay = (dd >= 1 && dd <= 31) || (dd >= 61 && dd <= 91);
    if (mm < 1 || mm > 12 || !validDay) return;
    const valid = luhn(ten);
    add({ category: "privacy", severity: valid ? "red" : "yellow", rule: valid ? "pnr" : "pnr-like", label: valid ? "Personnummer synligt" : "Möjligt personnummer", match: m[0],
      advice: valid ? "Ta bort eller maskera (t.ex. 19850412-••••). Använd aldrig verkliga personnummer i exempel." : "Kontrollera att det inte är ett verkligt personnummer, annars maskera." }, m.index ?? 0, m[0].length);
  });
  run(EMAIL_RE, (m) => {
    if (OWN_EMAIL_DOMAINS.test(m[0])) return;
    const known = privacy?.emails.has(m[0].toLowerCase());
    add({ category: "privacy", severity: known ? "red" : "yellow", rule: known ? "email-user" : "email", label: known ? "Registrerad användares mejladress" : "Extern mejladress", match: m[0],
      advice: known ? "Ta bort – adressen tillhör en registrerad användare eller arbetare." : "Kontrollera att adressen inte tillhör en kund eller privatperson." }, m.index ?? 0, m[0].length);
  });
  run(PHONE_RE, (m) => {
    const d = normalizePhone(m[0]);
    const known = privacy?.phones.has(d);
    const fictional = !known && looksFictional(d);
    add({ category: "privacy", severity: known ? "red" : fictional ? "green" : "yellow", rule: known ? "phone-user" : fictional ? "phone-demo" : "phone", match: m[0],
      label: known ? "Registrerad persons telefonnummer" : fictional ? "Exempelnummer (ser fiktivt ut)" : "Mobilnummer",
      advice: known ? "Ta bort – numret tillhör en registrerad person." : fictional ? "Ser ut som ett påhittat exempel – låg risk." : "Kontrollera att numret inte tillhör en kund eller privatperson." }, m.index ?? 0, m[0].length);
  });
  if (privacy && (privacy.names.size || privacy.companies.size)) {
    const words = [...text.matchAll(WORD_RE)].map((w) => ({ w: w[0].toLowerCase(), i: w.index ?? 0, len: w[0].length }));
    for (let a = 0; a < words.length; a++) {
      for (let n = 2; n <= privacy.maxWords && a + n <= words.length; n++) {
        const parts = words.slice(a, a + n);
        const key = parts.map((p) => p.w).join(" ");
        const start = parts[0].i, end = parts[n - 1].i + parts[n - 1].len;
        if (privacy.names.has(key)) add({ category: "privacy", severity: "red", rule: "name-user", label: "Namn på registrerad person", match: text.slice(start, end), advice: "Namnet finns registrerat i tjänsten. Ta bort eller byt till ett påhittat exempel om det inte är godkänt." }, start, end - start);
        else if (privacy.companies.has(key)) add({ category: "privacy", severity: "red", rule: "company-customer", label: "Registrerad kunds företagsnamn", match: text.slice(start, end), advice: "Företaget finns registrerat i tjänsten. Visa kunder bara med uttryckligt godkännande." }, start, end - start);
      }
    }
  }
  return [...found.values()];
}

export function parseSitemap(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => decodeEntities(m[1]));
}

export function toSitePath(site: RiskSite, url: string): string | null {
  try {
    const u = new URL(url, RISK_ORIGINS[site]);
    const host = u.hostname.replace(/^www\./, "");
    const allowed = new URL(RISK_ORIGINS[site]).hostname;
    const alias = site === "entreprenadkoll" ? ["entreprenadkoll.eu", "entreprenadkoll.info"] : site === "pizzaregistret" ? ["pizzeriaregistret.se"] : site === "restaurangboken" ? ["personalloggen.se"] : ["byggliggaren.eu"];
    if (host !== allowed && !alias.includes(host)) return null;
    return `${u.pathname}${u.search}` || "/";
  } catch { return null; }
}

async function fetchWithTimeout(url: string) {
  return fetch(url, { headers: { "User-Agent": "ByggliggarenBrandRisk/1.0" }, redirect: "follow", signal: AbortSignal.timeout(15000) });
}

export async function listSitePaths(site: RiskSite): Promise<{ paths: string[]; error?: string }> {
  const origin = RISK_ORIGINS[site];
  try {
    const res = await fetchWithTimeout(`${origin}/sitemap.xml`);
    if (!res.ok) return { paths: ["/"], error: `Sitemap svarade HTTP ${res.status}` };
    let locs = parseSitemap(await res.text());
    const nested = locs.filter((l) => /\.xml(?:$|\?)/i.test(l)).slice(0, 5);
    if (nested.length) {
      locs = locs.filter((l) => !nested.includes(l));
      for (const n of nested) {
        const r = await fetchWithTimeout(n).catch(() => null);
        if (r?.ok) locs.push(...parseSitemap(await r.text()));
      }
    }
    const paths = new Set<string>(["/", "/llms.txt", ...(site === "byggliggaren" ? [MANUAL_PATH] : [])]);
    for (const l of locs) { const p = toSitePath(site, l); if (p) paths.add(p); }
    return { paths: [...paths].slice(0, 500) };
  } catch (e) {
    return { paths: ["/"], error: e instanceof Error ? e.message : "Kunde inte läsa sitemap" };
  }
}

export const MANUAL_PATH = "/anvandarmanual.pdf";

export async function scanPaths(site: RiskSite, paths: string[], privacy?: PrivacyIndex): Promise<RiskPage[]> {
  const origin = RISK_ORIGINS[site];
  const out: RiskPage[] = new Array(paths.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(6, paths.length) }, async () => {
    while (next < paths.length) {
      const i = next++;
      const path = paths[i];
      try {
        if (site === "byggliggaren" && path === MANUAL_PATH) {
          const text = MANUAL_PAGES.map((p, n) => `Sida ${n + 1}: ${p}`).join(" ");
          out[i] = { path, status: 200, findings: scanText(site, text, privacy).slice(0, 120) };
          continue;
        }
        const res = await fetchWithTimeout(`${origin}${path}`);
        const body = await res.text();
        const isHtml = (res.headers.get("content-type") ?? "").includes("html");
        const text = isHtml ? extractText(body) : body.replace(/\s+/g, " ");
        out[i] = { path, status: res.status, findings: res.ok ? scanText(site, text, privacy).slice(0, 120) : [] };
      } catch (e) {
        out[i] = { path, status: 0, error: e instanceof Error ? e.message : "Kunde inte hämtas", findings: [] };
      }
    }
  }));
  return out;
}
