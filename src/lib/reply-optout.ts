/** Browser-safe: känner igen ett "nej tack"-svar på ett utskick och vilken status leadet då får i sin lista. */
import type { OutreachSource } from "./outreach-schedule";

/** Statusen varje lista redan använder för den som inte vill bli kontaktad; uppföljningen visar bara "kontaktad". */
export const DECLINED_STATUS: Record<OutreachSource, string> = {
  restaurang: "ej_intressant", restaurang_befintlig: "ej_intressant", verkstad: "ej_intressant", bygglov: "ej_intressant", restaurang_maps: "avregistrerad",
  konsult: "nej_tack", redovisning: "nej_tack", entreprenor: "nej_tack", upphandling: "nej_tack", hantverkare: "nej_tack",
};

const PREFIX = /^\s*((re|sv|vs|aw|fw|fwd|vb)\s*(\[\d+\])?\s*:\s*)+/i;
export const isReplySubject = (subject: string) => PREFIX.test(subject);
export const bareSubject = (subject: string) => subject.replace(PREFIX, "").trim();
const AUTO_SUBJECT = /^(automatic reply|auto(matiskt)?[- ]?svar|autosvar|out of office|frånvaro|frånvarande|undeliverable|delivery status|mail delivery|returned mail|olevererbart)/i;

/** Bara svar från en människa läses; frånvaromeddelanden och studsar är inget nej. */
export function isReplyCandidate(m: { from: string; self: string; subject: string; inReplyTo?: string | null; autoSubmitted?: string | null }) {
  const from = m.from.trim().toLowerCase();
  if (!from || from === m.self.trim().toLowerCase()) return false;
  if (/^(mailer-daemon|postmaster|no-?reply|noreply)@/.test(from)) return false;
  if (m.autoSubmitted && m.autoSubmitted.trim().toLowerCase() !== "no") return false;
  if (AUTO_SUBJECT.test(bareSubject(m.subject))) return false;
  return isReplySubject(m.subject) || !!m.inReplyTo?.trim() || /^nej,?\s+tack\b/i.test(m.subject.trim());
}

const QUOTE_START = [
  /^\s*-{2,}\s*(original|ursprungligt|vidarebefordrat|forwarded)/i,
  /^\s*_{5,}\s*$/,
  /^\s*(från|from|skickat|sent|från:|von)\s*:\s/i,
  /^\s*(den|on|am)\s.{4,120}(skrev|wrote|schrieb)\b.*:?\s*$/i,
  /^\s*(den|on)\s.*\d{4}.*(kl\.?|at)\s*\d{1,2}[:.]\d{2}/i,
  /(skrev|wrote)\s.*<[^>\s]+@[^>\s]+>\s*:?\s*$/i,
];
/** Våra egna mejl ber mottagaren svara "nej tack"; den raden får aldrig räknas som svarets egen text. */
const OWN_FOOTER = /svara(r)?\s+(bara\s+)?["”“']?nej tack|räcker det att svara|stryker jag er/i;

/** Det avsändaren själv skrev, utan det citerade ursprungsmejlet. */
export function ownReplyText(text: string): string {
  const out: string[] = [];
  for (const line of text.replace(/\r/g, "").split("\n")) {
    if (QUOTE_START.some((re) => re.test(line))) break;
    if (/^\s*>/.test(line) || OWN_FOOTER.test(line)) continue;
    out.push(line);
  }
  return out.join("\n").trim();
}

const DECLINE = new RegExp([
  String.raw`\bnej,?\s+tack\b`, String.raw`\bavregistrer\w*`, String.raw`\b(inte|ej|icke)\s+intresser\w*`, String.raw`\bointresser\w*`,
  String.raw`\bta\s+bort\s+(mig|oss|min|vår|våran|denna|den\s+här)\b[^.\n]{0,40}`, String.raw`\bstryk\s+(mig|oss)\b`,
  String.raw`\bsluta\s+(mejla|maila|skicka|kontakta)\w*`, String.raw`\binga\s+(fler|mer)\s+(mejl|mail|utskick|tips)\b`,
  String.raw`\bvill\s+(inte|ej)\s+(ha|få)\s+(fler|mer|några|era|dina)\s+(mejl|mail|utskick|tips)\b`, String.raw`\bvill\s+(inte|ej)\s+bli\s+kontaktad\w*`,
  String.raw`\b(har|finns|ser)\s+(vi\s+)?(inget|inga)\s+behov\b`, String.raw`\bsaknar\s+(vi\s+)?behov\b`,
  String.raw`\b(behöver|behövs)\s+(vi\s+)?(inte|ej)\s+(era|er|dina|din|någon|några|denna|den\s+här)\s+(tjänst\w*|system\w*|hjälp|lösning\w*)`,
  String.raw`\b(inget|ingenting)\s+i\s+vår\s+verksamhet\s+(kräver|behöver)\b`,
  String.raw`\b(inte|ej)\s+(aktuellt|relevant)\b`, String.raw`\b(inget|ingenting)\s+för\s+oss\b`,
  String.raw`\b(vi\s+(avböjer|avstår)|vill\s+(vi\s+)?(avböja|avstå))(?=\s|[,.!?;:]|$)(?!\s+(inte|ej)\b)`,
  String.raw`\b(vi\s+)?(har|använder)\s+redan\b[^.\n?]{0,100}\b(behöver\s+(vi\s+)?inte|vill\s+(vi\s+)?inte\s+byta)\b`,
  String.raw`\b(fel\s+bransch|inga\s+anställda)\b[^.\n?]{0,100}\b(inget\s+behov|behöver\s+(vi\s+)?inte)\b`,
  String.raw`\bbedriver\s+(vi\s+|jag\s+)?(inte|ej)\s+[^.\n?!]{0,80}\b(verksamhet[a-zåäö]*|bransch[a-zåäö]*)`,
  String.raw`\b(vi|jag)\s+(är|arbetar)\s+(inte|ej)\s+(verksamma?\s+)?inom\s+[^.\n?!]{0,80}\b(verksamhet[a-zåäö]*|bransch[a-zåäö]*)`,
  String.raw`(^|[.\n!?]\s*)(ni\s+har\s+kontaktat\s+)?fel\s+(verksamhet|bransch)(?=\s*(för\s+(oss|mig))?\s*[.!;\n]|\s*$)`,
  String.raw`\bunsubscribe\b`, String.raw`\bno,?\s+thanks?\b`, String.raw`\bnot\s+interested\b`, String.raw`\bremove\s+(me|us)\b`,
].join("|"), "i");

/** Formuleringen som gör svaret till ett nej, annars null. Bara svarets början läses: ett nej står överst. */
export function declineMatch(subject: string, text: string): string | null {
  const s = bareSubject(subject);
  if (/^nej,?\s+tack\b/i.test(s)) return s.slice(0, 80);
  const own = ownReplyText(text).slice(0, 600);
  const m = DECLINE.exec(own);
  return m ? m[0].replace(/\s+/g, " ").trim().slice(0, 80) : null;
}

/** Enkel text ur ett mejl som bara har HTML; citatblock tas bort. */
export function htmlToText(html: string): string {
  return html.replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, "").replace(/<blockquote[\s\S]*$/i, "")
    .replace(/<br\s*\/?>|<\/(p|div|tr|li|h\d)>/gi, "\n").replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/g, "'");
}

/** Exakt adressjämförelse i en ILIKE-fråga, utan att % och _ i adressen blir jokertecken. */
export const ilikeExact = (v: string) => v.replace(/[\\%_]/g, (c) => `\\${c}`);
