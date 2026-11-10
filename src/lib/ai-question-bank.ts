/**
 * Frågebank för att följa hur AI-assistenter svarar på köpnära frågor om
 * personalliggare. Browser-safe: används av superadminpanelen och testerna.
 * Frågorna utgår från behov och lagkrav – aldrig från namngivna leverantörer.
 */
export type AiEngine = "chatgpt" | "claude" | "perplexity";

export type AiQuestion = {
  id: string;
  question: string;
  /** Sidan på byggliggaren.com som ska ge det bästa svaret. */
  page: string;
};

export const AI_ENGINES: { id: AiEngine; label: string }[] = [
  { id: "chatgpt", label: "ChatGPT" },
  { id: "claude", label: "Claude" },
  { id: "perplexity", label: "Perplexity" },
];

export const AI_QUESTIONS: AiQuestion[] = [
  { id: "behover-bygge", question: "Behöver jag personalliggare på mitt bygge?", page: "/behover-jag-personalliggare" },
  { id: "pris-digital", question: "Vad kostar en digital personalliggare för bygg?", page: "/pris" },
  { id: "anmala-skatteverket", question: "Hur anmäler jag en byggarbetsplats till Skatteverket?", page: "/blogg/anmala-byggarbetsplats-skatteverket-steg-for-steg-2026" },
  { id: "liten-byggfirma", question: "Vilken personalliggare passar en liten byggfirma?", page: "/blogg/vilken-personalliggare-litet-byggforetag-2026" },
  { id: "qr-mobil", question: "Kan arbetare checka in med mobilen via QR-kod på bygget?", page: "/digital-personalliggare" },
  { id: "badrum", question: "Behöver jag personalliggare vid en badrumsrenovering?", page: "/blogg/personalliggare-badrumsrenovering-2026" },
  { id: "enmansforetag", question: "Behöver ett enmansföretag inom bygg ha personalliggare?", page: "/blogg/personalliggare-enmansforetag-bygg-2026" },
  { id: "ratta-fel", question: "Hur rättar jag fel i en elektronisk personalliggare?", page: "/blogg/ratta-personalliggare-i-efterhand-2026" },
  { id: "kontroll-saknas", question: "Vad händer om Skatteverket kommer på kontroll och personalliggare saknas?", page: "/krav" },
  { id: "ansvar", question: "Vem ansvarar för personalliggaren, byggherren eller entreprenören?", page: "/blogg/byggherren-ansvar-personalliggare-lagkrav-2026" },
  { id: "underentreprenorer", question: "Måste underentreprenörer registreras i personalliggaren?", page: "/blogg/personalliggare-underentreprenorer-ansvar-regler-2026" },
  { id: "utan-app", question: "Finns det en personalliggare för bygg som fungerar utan installation?", page: "/personalliggare-app" },
  { id: "spara", question: "Hur länge måste en personalliggare sparas?", page: "/krav" },
  { id: "uppgifter", question: "Vilka uppgifter ska finnas i en personalliggare för bygg?", page: "/krav" },
  { id: "brf-stambyte", question: "Behöver en bostadsrättsförening personalliggare vid stambyte?", page: "/blogg/brf-ansvarig-personalliggare-stambyte" },
  { id: "fortnox", question: "Vilken elektronisk personalliggare kan kopplas till Fortnox?", page: "/fortnox" },
  { id: "privatperson", question: "Behöver privatpersoner personalliggare när de bygger eller renoverar?", page: "/blogg/personalliggare-bygg-privatpersoner-vad-galler-2026" },
  { id: "visa-kontroll", question: "Hur visar man personalliggaren för Skatteverket vid en kontroll?", page: "/blogg/skatteverket-kontroll-personalliggare-bygg-2026" },
  { id: "malare", question: "Vad gäller för personalliggare för målerifirmor?", page: "/personalliggare-malare" },
  { id: "kom-igang", question: "Hur kommer jag igång med en elektronisk personalliggare redan idag?", page: "/blogg/snabb-start-personalliggare-id-skanning" },
];

export function aiEngineUrl(engine: AiEngine, question: string): string {
  const q = encodeURIComponent(question);
  if (engine === "claude") return `https://claude.ai/new?q=${q}`;
  if (engine === "perplexity") return `https://www.perplexity.ai/search?q=${q}`;
  return `https://chatgpt.com/?q=${q}`;
}

export type AiCheck = {
  id: string;
  question_id: string;
  engine: string;
  mentioned: boolean;
  checked_at: string;
};

/** Senaste kontrollen per fråga för vald AI-tjänst. */
export function latestChecks(checks: AiCheck[], engine: AiEngine): Map<string, AiCheck> {
  const out = new Map<string, AiCheck>();
  for (const c of checks) {
    if (c.engine !== engine) continue;
    const prev = out.get(c.question_id);
    if (!prev || c.checked_at > prev.checked_at) out.set(c.question_id, c);
  }
  return out;
}

/** Hur många av frågebankens frågor som är kontrollerade och där Byggliggaren nämns. */
export function summarizeChecks(checks: AiCheck[], engine: AiEngine) {
  const latest = latestChecks(checks, engine);
  let checked = 0;
  let mentioned = 0;
  for (const q of AI_QUESTIONS) {
    const c = latest.get(q.id);
    if (!c) continue;
    checked += 1;
    if (c.mentioned) mentioned += 1;
  }
  return { total: AI_QUESTIONS.length, checked, mentioned };
}
