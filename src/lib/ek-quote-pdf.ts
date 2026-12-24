import { ROT_ESTIMATE_NOTE, ekDate, formatKr, housingLines, materialLine, priceLine, rotEstimate, rotHourlyRate, rotNotice, rotPriceNote, timeLine, type EkHousing, type EkPriced } from "./ek-jobs";

export const EK_TERMS_SOURCE_URL = "https://publikationer.konsumentverket.se/produkter-och-tjanster/boende-och-hantverkstjanster/bo-2017-03-hantverkarformularet-17";

export type EkQuote = EkPriced & Partial<EkHousing> & { firm_name: string; firm_org_nr: string; firm_logo_data?: string; terms_version?: string; customer_name: string; customer_phone?: string; address: string; description: string; start_date?: string | null; end_date?: string | null; kind?: string; rot_eligible?: boolean | null; quote_no?: number | null; terms_rev?: number | null; sent_at?: string | null; approved_at?: string | null } & Partial<EkJobTerms> & Partial<EkFirmContact>;

/** Terms the craftsman sets per job. Null or empty means the form's own default wording, as on agreements from before the choice. */
/** Consumer withdrawal terms: the 14-day right with its form, or an urgent repair the customer asked for. Null on agreements from before the choice. */
export type EkWithdrawal = "standard" | "bradskande" | null;
export type EkJobTerms = { payment_days: number | null; oral_change_limit: number | null; extra_terms: string; withdrawal: EkWithdrawal; warranty: string; insurance: string };
/** How the customer reaches the firm; all optional, saved on the account and copied to each job. */
export type EkFirmContact = { firm_phone: string; firm_email: string; firm_address: string; firm_contact: string };
export const EK_MAX_WARRANTY = 300;
/** Quotes made with this wording or later state how long they are valid, what applies to changed times and the final walkthrough. */
export const EK_TERMS_REV = 2;
export const EK_QUOTE_VALID_DAYS = 30;
const hasRev = (q: { terms_rev?: number | null; terms_version?: string }) => (q.terms_rev ?? 1) >= EK_TERMS_REV && q.terms_version === "hf17";
const stockholmDay = (iso: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date(iso));
/** "24 dec. 2026 22:13" in Swedish time, with plain spaces so the PDF font can write it. */
export const ekApprovedTime = (iso: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso)).replace(/\u00a0|\u202f/g, " ");

/**
 * Number, date and validity for the top of the quote. The date is the day it was sent, or today for a draft.
 * Validity is only stated on quotes made with the wording that includes it, and no longer once the customer has approved.
 */
export function quoteMetaLines(q: Pick<EkQuote, "quote_no" | "sent_at" | "approved_at" | "terms_rev" | "terms_version" | "kind">, today: string): string[] {
  const day = q.sent_at ? stockholmDay(q.sent_at) : today;
  const valid = hasRev(q) && q.kind !== "tillagg" && !q.approved_at ? new Date(dayOf(day) + EK_QUOTE_VALID_DAYS * 86400000).toISOString().slice(0, 10) : "";
  return [q.quote_no ? `Offertnr ${q.quote_no}` : "", ekDate(day) ? `Datum ${ekDate(day)}` : "", valid ? `Giltig t.o.m. ${ekDate(valid)}` : ""].filter(Boolean);
}
/** The firm's contact details as lines under its name; nothing for what is not filled in. */
export function firmContactLines(q: Partial<EkFirmContact>): string[] {
  return [q.firm_contact?.trim() ? `Kontakt: ${q.firm_contact.trim()}` : "", q.firm_address?.trim() ?? "", q.firm_phone?.trim() ? `Tel. ${q.firm_phone.trim()}` : "", q.firm_email?.trim() ?? ""].filter(Boolean);
}
/** The agreed times, and for newer quotes what applies when they change. */
export function timeLines(q: Pick<EkQuote, "start_date" | "end_date" | "terms_rev" | "terms_version">): string[] {
  const line = timeLine(q);
  return line ? [line, ...(hasRev(q) ? ["Behöver tiderna ändras meddelar hantverkaren beställaren så snart som möjligt. Vid försening gäller konsumenttjänstlagen och de allmänna bestämmelserna."] : [])] : [];
}
export const EK_WITHDRAWAL_DAYS = 14;
const DISTANCE_ACT = "lagen (2005:59) om distansavtal och avtal utanför affärslokaler";
export const toWithdrawal = (value: unknown): EkWithdrawal => value === "standard" || value === "bradskande" ? value : null;

const dayOf = (iso: string) => { const [y, m, d] = iso.slice(0, 10).split("-").map(Number); return Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1); };
/** The last day the customer can withdraw, as YYYY-MM-DD in Swedish time, counted from the day of approval. */
export function withdrawalLastDay(approvedAt: string): string {
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date(approvedAt));
  return new Date(dayOf(day) + EK_WITHDRAWAL_DAYS * 86400000).toISOString().slice(0, 10);
}
/**
 * The customer is asked about an early start only when the right of withdrawal applies and the work may begin
 * within the period: a start date inside it, or no start date at all. `today` is YYYY-MM-DD.
 */
export function asksEarlyStart(q: { withdrawal?: EkWithdrawal; kind?: string; start_date?: string | null }, today: string): boolean {
  if (q.withdrawal !== "standard" || q.kind === "tillagg") return false;
  return !q.start_date || dayOf(q.start_date) <= dayOf(today) + EK_WITHDRAWAL_DAYS * 86400000;
}
export const EK_EARLY_START_TEXT = `Jag vill att arbetet påbörjas innan ångerfristen på ${EK_WITHDRAWAL_DAYS} dagar har gått ut. Jag vet att jag betalar för det arbete som har utförts om jag ångrar mig, och att ångerrätten upphör när arbetet är helt utfört.`;

/** Right of withdrawal, the standard withdrawal form and complaints. Only on agreements where the craftsman's form has set the choice. */
function consumerTerms(q: { withdrawal?: EkWithdrawal; firm_name?: string; firm_org_nr?: string }): Section[] {
  if (!q.withdrawal) return [];
  const firm = [q.firm_name || "hantverkaren", q.firm_org_nr ? `org.nr ${q.firm_org_nr}` : ""].filter(Boolean).join(", ");
  const complaint = { title: "Reklamation", text: "Fel i arbetet reklameras till hantverkaren inom skälig tid efter att felet märktes eller borde ha märkts. En reklamation inom två månader efter att felet märktes är alltid i rätt tid. Reklamation kan inte göras senare än tre år efter att arbetet avslutades, eller tio år när arbetet gäller mark, byggnader eller andra fasta saker (konsumenttjänstlagen)." };
  if (q.withdrawal === "bradskande") return [
    { title: "Ångerrätt", text: `Arbetet är en brådskande reparation eller underhållsåtgärd som beställaren uttryckligen har bett hantverkaren att komma och utföra. För sådant arbete finns ingen ångerrätt enligt ${DISTANCE_ACT}.` },
    complaint,
  ];
  return [
    { title: "Ångerrätt", text: `Är beställaren konsument och avtalet ingås på distans eller utanför hantverkarens affärslokal har beställaren rätt att ångra avtalet inom ${EK_WITHDRAWAL_DAYS} dagar från den dag avtalet godkändes, enligt ${DISTANCE_ACT}.\n- Den som vill ångra sig meddelar hantverkaren tydligt inom ångerfristen, till exempel med ångerblanketten nedan. Det räcker att meddelandet skickas innan fristen har gått ut.\n- Har beställaren uttryckligen begärt att arbetet ska påbörjas under ångerfristen och sedan ångrar sig, betalar beställaren en proportionell andel av priset för det arbete som har utförts.\n- Ångerrätten upphör när arbetet är helt utfört, om beställaren uttryckligen har samtyckt till att arbetet påbörjas och gått med på att ångerrätten då upphör.` },
    { title: "Ångerblankett", text: `Fyll i och skicka den här blanketten bara om du vill ångra avtalet.\nTill: ${firm}\nJag/vi meddelar härmed att jag/vi frånträder mitt/vårt avtal om följande tjänst:\nBeställdes den:\nKonsumentens/konsumenternas namn:\nKonsumentens/konsumenternas adress:\nKonsumentens/konsumenternas underskrift (endast för pappersformulär):\nDatum:` },
    complaint,
  ];
}
export const EK_PAYMENT_DAYS = [10, 14, 20, 30] as const;
/** The form's default of one month, until the craftsman has chosen something else. */
export const EK_DEFAULT_PAYMENT_DAYS = 30;
export const EK_MAX_ORAL_LIMIT = 99999;
export const EK_MAX_EXTRA_TERMS = 1500;

/** One line for the craftsman: what the customer will be asked to approve besides scope and price. */
export function termsSummary(q: Partial<EkJobTerms>): string {
  return [
    `Betalning ${q.payment_days ? `${q.payment_days} dagar` : "en månad"}`,
    q.oral_change_limit ? `småtillägg muntligt upp till ${formatKr(q.oral_change_limit)}` : "tillägg skriftligen",
    ...(q.withdrawal === "bradskande" ? ["brådskande reparation, ingen ångerrätt"] : []),
    ...(q.extra_terms?.trim() ? ["egna villkor"] : []),
    ...(q.warranty?.trim() ? ["garanti"] : []),
    ...(q.insurance?.trim() ? ["försäkring"] : []),
  ].join(" · ");
}

type Section = { title: string; text: string };
const usesHf17 = (q: Pick<EkQuote, "terms_version">) => q.terms_version === "hf17";

/**
 * What applies to changes and payment. Only agreements made with Hantverkarformuläret 17 carry these, in the form's own
 * default wording, so older agreements never gain terms afterwards. An addition follows its agreement.
 */
export function quoteTerms(q: Pick<EkQuote, "terms_version" | "kind" | "price_model" | "terms_rev"> & Partial<EkJobTerms> & { firm_name?: string; firm_org_nr?: string }): Section[] {
  if (!usesHf17(q) || q.kind === "tillagg") return [];
  return [
    { title: "G. Ändringar och tilläggsarbeten", text: `Ändringar och tilläggsarbeten avtalas skriftligen som tillägg till denna offert innan de utförs, med omfattning, pris och eventuell påverkan på tiden.${q.oral_change_limit ? ` Mindre ändringar och tilläggsarbeten upp till sammanlagt ${formatKr(q.oral_change_limit)} inkl. moms för hela uppdraget får i stället avtalas muntligen.` : ""}${q.price_model === "lopande" ? " På löpande räkning debiteras de enligt samma timpris och materialvillkor som under D, om inget annat anges i tillägget." : ""}` },
    { title: "H. Betalning", text: `${q.payment_days ? "För betalningen gäller följande:" : "Om inget annat har avtalats gäller följande:"}\n- De arbeten som anges i fakturan ska vara utförda när fakturering sker.\n- Fakturan ska betalas inom ${q.payment_days ? `${q.payment_days} dagar` : "en månad"} efter att beställaren mottagit den.\n- Om betalningen inte sker i rätt tid betalar beställaren dröjsmålsränta enligt räntelagen.` },
    ...(q.extra_terms?.trim() ? [{ title: "Övriga villkor", text: q.extra_terms.trim() }] : []),
    ...(hasRev(q) ? [{ title: "Slutkontroll", text: "När arbetet är klart går hantverkaren och beställaren igenom det tillsammans om någon av dem begär det.\n- Anmärkningar skrivs ned. Fel som hantverkaren ansvarar för åtgärdas inom skälig tid.\n- Genomgången begränsar inte beställarens rätt att reklamera fel som märks senare." }] : []),
    ...(q.insurance?.trim() ? [{ title: "Ansvarsförsäkring", text: `Hantverkaren har uppgett följande om sin ansvarsförsäkring: ${q.insurance.trim()}` }] : []),
    ...consumerTerms(q),
    // A guarantee is the craftsman's own promise and is kept apart from the statutory right to complain.
    ...(q.warranty?.trim() ? [{ title: "Garanti", text: `Utöver rätten att reklamera enligt konsumenttjänstlagen lämnar hantverkaren följande garanti: ${q.warranty.trim()}\nGarantin begränsar inte beställarens rättigheter enligt lag.` }] : []),
  ];
}

/** The preliminary amounts after ROT, in words; empty unless the job is stated to give ROT. */
export function rotPriceLines(q: EkPriced & { rot_eligible?: boolean | null; kind?: string }): string[] {
  const estimate = rotEstimate(q); const hourly = rotHourlyRate(q);
  if (estimate) return [`Preliminärt ROT-avdrag: ${formatKr(estimate.deduction)}. Att betala efter ROT-avdrag: ${formatKr(estimate.toPay)}.`, ROT_ESTIMATE_NOTE];
  return hourly != null ? [`Timpris efter preliminärt ROT-avdrag: ${formatKr(hourly)}/timme.`, ROT_ESTIMATE_NOTE] : [];
}

/**
 * The quote follows the headings of Hantverkarformuläret 17 (A parties, B scope, D price, E ROT, F times, G changes, H payment).
 * Every line comes from the saved job; headings without information are left out and the official terms stay a separate document.
 */
export function quoteSections(q: EkQuote): Section[] {
  const addition = q.kind === "tillagg";
  const housing = housingLines({ ...q, housing_type: q.housing_type === "lagenhet" ? "lagenhet" : "villa" });
  const firm = [q.firm_name || "Din hantverkare", q.firm_org_nr ? `org.nr ${q.firm_org_nr}` : ""].filter(Boolean).join(", ");
  const note = rotPriceNote(q.rot_eligible);
  // Agreements from before the ROT choice keep their wording; with the choice, section E always states it, with the reservation.
  const [stated, ...reservations] = rotNotice(q.rot_eligible);
  const rot = stated ? [stated, ...(q.rot_eligible ? housing : []), ...reservations] : housing.length ? ["Uppgifter för eventuellt ROT-avdrag:", ...housing, "ROT-avdrag räknas bara på arbetet, aldrig på material."] : [];
  return [
    { title: "A. Parter", text: [`Köpare: ${q.customer_name || "-"}`, `Säljare: ${firm}`, ...firmContactLines(q)].join("\n") },
    { title: "B. Omfattning", text: [q.address ? `Adress där arbetet utförs: ${q.address}` : "", addition ? "Det här tillkommer:" : "Det här ska göras:", q.description].filter(Boolean).join("\n") },
    { title: "D. Pris", text: [`${priceLine(q)}${/[.!?]$/.test(priceLine(q)) ? "" : "."}`, note, ...rotPriceLines(q)].filter(Boolean).join("\n") },
    ...(rot.length && !addition ? [{ title: "E. ROT-avdrag", text: rot.join("\n") }] : []),
    ...(timeLines(q).length ? [{ title: "F. Tider", text: timeLines(q).join("\n") }] : []),
    ...quoteTerms(q),
    ...(usesHf17(q) ? [{ title: "Allmänna bestämmelser", text: `För arbetet gäller de allmänna bestämmelserna till Hantverkarformuläret 17. Läs originalet på Konsumentverkets webbplats. Ingen original-PDF bifogas av Entreprenadkoll.\n${EK_TERMS_SOURCE_URL}` }] : []),
  ];
}

export type EkPdfSection = Section;
/** Photos are added last, one per page, already converted to JPEG by the caller. */
export type EkPdfDoc = { title: string; subtitle: string; logo?: string; sections: Section[]; quote?: EkQuote; today?: string; photos?: { jpeg: Uint8Array; caption: string }[] };

/** The shared look of Entreprenadkoll's documents: optional logo, title, ruled sections and a page footer. */
export async function renderEkPdf(input: EkPdfDoc): Promise<Blob> {
  const { PDFDocument, PDFName, PDFString, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.09, 0.1, 0.11), muted = rgb(0.38, 0.4, 0.42);
  let page = doc.addPage([595.28, 841.89]), y = 790;
  const safe = (s: string) => Array.from(s).map(c => { if (c === "\n") return c; try { regular.encodeText(c); return c; } catch { return "?"; } }).join("");
  const write = (s: string, size = 10, strong = false, x = 48, width = 499) => {
    const font = strong ? bold : regular;
    for (const raw of safe(s).split("\n")) {
      // A line that starts with "- " is a point: a bullet with the text indented under itself, so long points stay readable.
      const bullet = /^\s*[-•*]\s+/.exec(raw);
      const point = !!bullet;
      const paragraph = bullet ? raw.slice(bullet[0].length) : raw;
      const left = point ? x + 12 : x;
      let line = "", first = true;
      const draw = () => {
        if (y < 65) { page = doc.addPage([595.28, 841.89]); y = 790; }
        if (point && first) page.drawText("\u2022", { x: x + 2, y, size, font, color: ink });
        first = false;
        page.drawText(line, { x: left, y, size, font, color: ink });
        if (paragraph === EK_TERMS_SOURCE_URL && line) {
          const link = doc.context.register(doc.context.obj({ Type: "Annot", Subtype: "Link", Rect: [left, y - 2, left + font.widthOfTextAtSize(line, size), y + size], Border: [0, 0, 0], A: { Type: "Action", S: "URI", URI: PDFString.of(EK_TERMS_SOURCE_URL) } }));
          const annotations = page.node.Annots() ?? doc.context.obj([]);
          annotations.push(link);
          page.node.set(PDFName.of("Annots"), annotations);
        }
        y -= size + 6; line = "";
      };
      const room = point ? width - 12 : width;
      for (const word of paragraph.split(" ")) {
        if (line && font.widthOfTextAtSize(`${line} ${word}`, size) > room) draw();
        for (const char of `${line ? " " : ""}${word}`) { if (font.widthOfTextAtSize(line + char, size) > room) draw(); line += char; }
      }
      draw();
      y -= point ? 3 : 4;
    }
  };
  const quote = input.quote;
  const rule = (position: number, heavy = false) => page.drawLine({ start: { x: 48, y: position }, end: { x: 547, y: position }, thickness: heavy ? 1 : 0.5, color: heavy ? ink : rgb(0.82, 0.83, 0.84) });
  if (quote) {
    if (input.logo) {
      const logo = await doc.embedPng(input.logo);
      const scale = Math.min(165 / logo.width, 46 / logo.height);
      page.drawImage(logo, { x: 48, y: 798 - logo.height * scale, width: logo.width * scale, height: logo.height * scale });
    } else {
      y = 784; write(quote.firm_name || "Din hantverkare", 16, true, 48, 260);
    }
    const title = safe(input.title.toUpperCase());
    const titleSize = input.title === "Offert" ? 22 : 15;
    page.drawText(title, { x: 547 - bold.widthOfTextAtSize(title, titleSize), y: 784, size: titleSize, font: bold, color: ink });
    // Number, date and validity sit right-aligned under the title, above the heavy rule.
    quoteMetaLines(quote, input.today ?? stockholmDay(new Date().toISOString())).forEach((line, index) => { const text = safe(line); page.drawText(text, { x: 547 - regular.widthOfTextAtSize(text, 9), y: 769 - index * 12, size: 9, font: regular, color: muted }); });
    y = 748;
    if (usesHf17(quote)) write("Upprättad med utgångspunkt i Hantverkarformuläret 17", 9);
    rule(y - 2, true); y -= 26;
  } else if (input.logo) {
    const logo = await doc.embedPng(input.logo);
    const scale = Math.min(180 / logo.width, 65 / logo.height);
    const h = logo.height * scale;
    page.drawImage(logo, { x: 48, y: y - h, width: logo.width * scale, height: h }); y -= h + 24;
  }
  if (!quote) {
    write(input.title, 23, true); y -= 4;
    write(input.subtitle, 10);
    y -= 18;
  }
  for (const section of input.sections) {
    if (y < 105) { page = doc.addPage([595.28, 841.89]); y = 790; }
    if (!quote || section.title !== "A. Parter") rule(y + 16);
    write(section.title, 12, true); y -= 6;
    if (quote && section.title === "A. Parter") {
      const start = y;
      write("SÄLJARE", 9, true, 48, 235);
      write(quote.firm_name || "Din hantverkare", 10, true, 48, 235);
      if (quote.firm_org_nr) write(`Org.nr ${quote.firm_org_nr}`, 10, false, 48, 235);
      for (const line of firmContactLines(quote)) write(line, 10, false, 48, 235);
      const leftEnd = y; y = start;
      write("KÖPARE", 9, true, 312, 235);
      write(quote.customer_name || "-", 10, true, 312, 235);
      y = Math.min(leftEnd, y);
    } else if (quote && section.title === "D. Pris") {
      const row = (label: string, value: string, strong = false) => {
        const start = y;
        write(label, 10, strong, 48, 285);
        const leftEnd = y; y = start;
        write(value, 10, strong, 380, 167);
        y = Math.min(leftEnd, y);
      };
      if (quote.price_model === "fast" && quote.fixed_price != null) {
        const material = quote.material_price ?? 0;
        const other = quote.other_price ?? 0;
        if (material > 0 || other > 0) {
          row("Arbete inkl. moms", formatKr(quote.fixed_price - material - other));
          if (material > 0) row("Material inkl. moms", formatKr(material));
          if (other > 0) row(`${quote.other_label || "Övrigt"} inkl. moms`, formatKr(other));
          rule(y + 5); y -= 7;
        }
        row("Fast pris inkl. moms", formatKr(quote.fixed_price), true);
        const estimate = rotEstimate(quote);
        if (estimate) {
          row("Preliminärt ROT-avdrag", `-${formatKr(estimate.deduction)}`);
          rule(y + 5); y -= 7;
          row("Att betala efter ROT-avdrag", formatKr(estimate.toPay), true);
        }
      } else if (quote.price_model === "lopande") {
        row("Timpris inkl. moms", quote.hourly_rate != null ? `${formatKr(quote.hourly_rate)}/timme` : "Enligt avtalet", true);
        const hourly = rotHourlyRate(quote);
        if (hourly != null) row("Timpris efter preliminärt ROT-avdrag", `${formatKr(hourly)}/timme`);
        y -= 3; write(materialLine(quote.material_markup_pct));
      } else write(priceLine(quote));
      const note = rotPriceNote(quote.rot_eligible);
      if (note) { y -= 3; write(note, 9); }
      if (rotEstimate(quote) || rotHourlyRate(quote) != null) write(ROT_ESTIMATE_NOTE, 9);
    } else write(section.text);
    y -= 14;
  }
  if (quote) {
    // Approval: the digital approval when it exists, otherwise lines to sign on a printout.
    if (y < 175) { page = doc.addPage([595.28, 841.89]); y = 790; }
    rule(y + 16);
    write("Godkännande", 12, true); y -= 6;
    const seller = [quote.firm_contact?.trim(), quote.firm_name || "hantverkaren"].filter(Boolean).join(", ");
    if (quote.approved_at) {
      write(`Godkänd digitalt av ${quote.customer_name || "beställaren"} ${ekApprovedTime(quote.approved_at)}, via beställarens personliga länk.`);
      write(`Offerten är lämnad av ${seller}.`);
    } else {
      write("Offerten godkänns digitalt via beställarens personliga länk. På en utskrift kan den i stället undertecknas här.", 9);
      y -= 30;
      for (const [left, right] of [["Beställarens underskrift", "Hantverkarens underskrift"], ["Namnförtydligande, ort och datum", "Namnförtydligande, ort och datum"]] as const) {
        page.drawLine({ start: { x: 48, y: y + 12 }, end: { x: 283, y: y + 12 }, thickness: 0.5, color: ink });
        page.drawLine({ start: { x: 312, y: y + 12 }, end: { x: 547, y: y + 12 }, thickness: 0.5, color: ink });
        page.drawText(safe(left), { x: 48, y, size: 8, font: regular, color: muted });
        page.drawText(safe(right), { x: 312, y, size: 8, font: regular, color: muted });
        y -= 40;
      }
    }
  }
  for (const photo of input.photos ?? []) {
    const image = await doc.embedJpg(photo.jpeg);
    page = doc.addPage([595.28, 841.89]);
    page.drawText(safe(photo.caption), { x: 48, y: 790, size: 11.5, font: bold, color: ink });
    const scale = Math.min(499 / image.width, 700 / image.height);
    page.drawImage(image, { x: 48, y: 770 - image.height * scale, width: image.width * scale, height: image.height * scale });
  }
  for (const [index, p] of doc.getPages().entries()) p.drawText(`Entreprenadkoll · ${index + 1} / ${doc.getPageCount()}`, { x: 48, y: 35, size: 8, font: regular, color: muted });
  doc.setTitle(input.title);
  return new Blob([await doc.save() as BlobPart], { type: "application/pdf" });
}

export function buildEkQuotePdf(q: EkQuote, today?: string): Promise<Blob> {
  return renderEkPdf({
    ...(today ? { today } : {}),
    title: q.kind === "tillagg" ? "Tillägg till offert" : "Offert",
    subtitle: [q.firm_name || "Din hantverkare", usesHf17(q) ? "Upprättad med utgångspunkt i Hantverkarformuläret 17" : ""].filter(Boolean).join(" · "),
    ...(q.firm_logo_data ? { logo: q.firm_logo_data } : {}),
    sections: quoteSections(q),
    quote: q,
  });
}
