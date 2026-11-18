/** Browser-safe helpers för redovisningsbyråer som partners (multiplikatorer) till Byggliggaren och Restaurangboken. */
export const ACCOUNTING_SCB_CODES = {
  "69201": "Redovisning och bokföring",
  "69202": "Bokslut och revision",
} as const;
export type AccountingScbCode = keyof typeof ACCOUNTING_SCB_CODES;
export const ACCOUNTING_DEFAULT_CODES: AccountingScbCode[] = ["69201", "69202"];
export const ACCOUNTING_ENRICH_BATCH = 60;
export const ACCOUNTING_PAGE_SIZE = 50;

/** SCB storleksklass 2–6 = 1–99 anställda; enmansbolag utan anställda och stora revisionskedjor tas inte med. */
export const ACCOUNTING_MIN_CLASS = 2;
export const ACCOUNTING_MAX_CLASS = 6;
export function isAccountingCompanySizeAllowed(cls: number | string | null | undefined) {
  const n = Number(cls);
  return cls != null && cls !== "" && Number.isFinite(n) && n >= ACCOUNTING_MIN_CLASS && n <= ACCOUNTING_MAX_CLASS;
}

/** Partnermejl: presenterar tjänsterna och frågar om behov hos byråns kunder. Inget erbjudande eller gratismånad. */
export function accountingEmail(r: { name: string; sni?: string | null }) {
  return {
    subject: "Personalliggare hos era kunder – ser ni ett behov?",
    body: [
      "Hej!",
      "",
      `Jag hör av mig till er på ${r.name.trim()} med en kort fråga. Många av era kunder inom bygg, restaurang, café och fordonsservice ska enligt lag föra elektronisk personalliggare, och det är ofta redovisningskonsulten som upptäcker att den saknas.`,
      "",
      "Vi driver två svenska digitala personalliggare som möter Skatteverkets krav: Byggliggaren för byggprojekt och Restaurangboken för restauranger och caféer. Personalen checkar in med sin egen mobil via en QR-kod, ingen hårdvara behövs, och arbetade timmar kan exporteras som underlag till lönen.",
      "",
      "Läs mer:",
      "https://byggliggaren.com",
      "https://restaurangboken.se",
      "",
      "Min fråga: ser ni ett behov av den här typen av tjänst hos era kunder? Jag tar gärna emot era synpunkter, och om det är intressant kan vi prata om hur ni enkelt kan tipsa kunder vidare.",
      "",
      "Vänliga hälsningar,",
      "Nicholas",
      "Byggliggaren och Restaurangboken",
      "info@byggliggaren.com",
      "",
      "Vill ni inte ha fler mejl från mig? Svara bara \"nej tack\" så stryker jag er direkt.",
    ].join("\n"),
  };
}
