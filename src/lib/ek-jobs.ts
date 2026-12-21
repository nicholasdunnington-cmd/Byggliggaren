/** Browser-safe rules for Entreprenadkoll: prices, statuses, the customer SMS and the invoice basis. */
import { toPeOrgNr } from "@/lib/company-registry";

export type EkPriceModel = "fast" | "lopande";
export type EkHousing = { housing_type: "villa" | "lagenhet"; property_designation: string; apartment_no: string; brf_org_nr: string; brf_name: string };

/** Only the chosen dwelling's details belong in the agreement; switching in the form retains both drafts. */
export function housingValues(input: EkHousing): EkHousing {
  return { housing_type: input.housing_type, property_designation: input.housing_type === "villa" ? input.property_designation.trim() : "", apartment_no: input.housing_type === "lagenhet" ? input.apartment_no.trim() : "", brf_org_nr: input.housing_type === "lagenhet" ? input.brf_org_nr.trim() : "", brf_name: input.housing_type === "lagenhet" ? input.brf_name.trim() : "" };
}

/** The dwelling details as the agreement states them; nothing for what is not filled in. */
export function housingLines(input: Pick<EkHousing, "housing_type"> & Partial<EkHousing>): string[] {
  if (input.housing_type === "villa") return input.property_designation ? [`Fastighetsbeteckning: ${input.property_designation}`] : [];
  const org = input.brf_org_nr ?? ""; const name = input.brf_name ?? "";
  return [
    ...(input.apartment_no ? [`Lägenhetsnummer: ${input.apartment_no}`] : []),
    ...(name && org ? [`Förening: ${name} (org.nr ${org})`] : name ? [`Förening: ${name}`] : org ? [`Föreningens org.nr: ${org}`] : []),
  ];
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
/** "12 jan. 2027" from a stored date; empty for anything that is not a date. */
export function ekDate(iso: string | null | undefined): string {
  if (!iso || !ISO_DATE.test(iso)) return "";
  const date = new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

/** When the work is done is optional: the agreement only mentions the dates that are filled in. */
export function timeLine(input: { start_date?: string | null; end_date?: string | null }): string {
  const start = ekDate(input.start_date); const end = ekDate(input.end_date);
  if (start && end) return `Arbetet påbörjas ${start} och ska vara klart senast ${end}.`;
  return start ? `Arbetet påbörjas ${start}.` : end ? `Arbetet ska vara klart senast ${end}.` : "";
}

/** A finish date before the start date is a typo, never an agreement. */
export const timeframeValid = (start: string | null | undefined, end: string | null | undefined) => !start || !end || end >= start;

/** Progress reflects filled-in information, never just visiting or skipping a step. */
export function ekStepComplete(step: number, input: { name: string; description: string; priced: boolean }): boolean {
  return step === 1 ? !!input.name.trim() : step === 2 ? !!input.description.trim() : step === 3 && input.priced;
}
export type EkStatus = "utkast" | "skickat" | "godkant" | "klart";

export type EkJobTab = "ongoing" | "waiting" | "done";
export function ekJobTab(value: unknown): EkJobTab {
  return value === "waiting" || value === "done" ? value : "ongoing";
}

/** Waiting changes remain visible even when the original agreement is approved or completed. */
export function jobMatchesTab(job: { status: string; changeWaiting: boolean }, tab: EkJobTab): boolean {
  if (tab === "waiting") return job.status === "skickat" || job.changeWaiting;
  if (tab === "done") return job.status === "klart";
  return job.status === "godkant";
}

/** Opens the list where there is something to do: approved jobs first, otherwise drafts and what awaits the customer. */
export function ekDefaultTab(jobs: { status: string; changeWaiting: boolean }[]): EkJobTab {
  if (jobs.some(job => job.status === "godkant")) return "ongoing";
  if (jobs.some(job => job.status === "utkast" || jobMatchesTab(job, "waiting"))) return "waiting";
  return jobs.some(job => job.status === "klart") ? "done" : "ongoing";
}

/** `material_price` is the material part of a fixed price; `material_markup_pct` the agreed markup on purchases for running account. */
export type EkPriced = { price_model: string; fixed_price: number | null; hourly_rate: number | null; material_price?: number | null; material_markup_pct?: number | null };
export type EkItem = EkPriced & { description: string; status: string };

export const formatKr = (amount: number) => `${new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 0 }).format(Math.round(amount)).replace(/\u00a0|\u202f/g, " ")} kr`;

/** Markup choices offered for material on running account; the craftsman may also type another percentage. */
export const EK_MARKUP_CHOICES = [0, 10, 12, 15] as const;
export const EK_DEFAULT_MARKUP = 12;
export const EK_MAX_MARKUP = 100;

/** Customers always see prices including VAT; the craftsman also sees the amount excluding 25 % VAT. */
export const exVat = (amount: number) => Math.round(amount / 1.25);

/**
 * The material term the customer approves. Agreements from before the markup existed (null) keep their wording.
 * The markup is stated on the purchase cost including VAT, which gives the same amount as markup plus VAT on the net cost.
 */
export function materialLine(markupPct: number | null | undefined): string {
  if (markupPct == null) return "Material till självkostnad enligt inköpsunderlag.";
  if (markupPct === 0) return "Material debiteras enligt redovisad inköpskostnad inkl. moms, utan påslag.";
  return `Material debiteras enligt redovisad inköpskostnad inkl. moms med ett materialpåslag om ${markupPct} %. Påslaget avser inköp, beställning, hantering, transporter och administration.`;
}

export function priceLine(item: EkPriced): string {
  if (item.price_model === "lopande") return `Löpande räkning: ${item.hourly_rate != null ? `${formatKr(item.hourly_rate)}/timme` : "timpris enligt avtalet"} inkl. moms. ${materialLine(item.material_markup_pct)}`;
  if (item.fixed_price == null) return "Fast pris";
  const material = item.material_price ?? 0;
  return `Fast pris: ${formatKr(item.fixed_price)} inkl. moms${material > 0 ? `, varav arbete ${formatKr(item.fixed_price - material)} och material ${formatKr(material)}` : ""}`;
}

/** The headline amount on a job or an addition: the fixed price, or the price model when the sum is not known in advance. */
export function priceHeadline(item: EkPriced): string {
  if (item.price_model === "lopande") return "Löpande räkning";
  return item.fixed_price != null ? formatKr(item.fixed_price) : "Fast pris";
}

/** What the headline leaves out: VAT, the labour and material split, or the hourly rate and material term. */
export function priceDetail(item: EkPriced): string {
  if (item.price_model === "lopande") return `${item.hourly_rate != null ? `${formatKr(item.hourly_rate)}/timme` : "Timpris enligt avtalet"} inkl. moms. ${materialLine(item.material_markup_pct)}`;
  const material = item.material_price ?? 0;
  return `Fast pris inkl. moms${material > 0 && item.fixed_price != null ? `, varav arbete ${formatKr(item.fixed_price - material)} och material ${formatKr(material)}` : ""}`;
}

const STOCKHOLM = "Europe/Stockholm";
/** Short Swedish time for lists: "idag kl. 19:56" the same day, otherwise "21 dec. kl. 19:40", with the year when it differs. */
export function ekShortTime(iso: string | null | undefined, now: Date = new Date()): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const day = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: STOCKHOLM, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  const time = new Intl.DateTimeFormat("sv-SE", { timeZone: STOCKHOLM, hour: "2-digit", minute: "2-digit" }).format(date);
  if (day(date) === day(now)) return `idag kl. ${time}`;
  const sameYear = day(date).slice(0, 4) === day(now).slice(0, 4);
  const label = new Intl.DateTimeFormat("sv-SE", { timeZone: STOCKHOLM, day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) }).format(date);
  return `${label} kl. ${time}`;
}

/** The latest thing that happened to a job, for the list: saved, sent or approved, and when. */
export function jobActivity(job: { status: string; sent_at?: string | null; approved_at?: string | null; updated_at?: string | null; created_at?: string | null }, now: Date = new Date()): string {
  const line = (label: string, iso: string | null | undefined) => { const when = ekShortTime(iso, now); return when ? `${label} ${when}` : ""; };
  if (job.status === "skickat") return line("Skickat", job.sent_at);
  if (isApproved(job.status)) return line("Godkänt", job.approved_at);
  return line("Sparat", job.updated_at ?? job.created_at);
}

/** An addition on running account without terms of its own follows the agreement's hourly rate and material markup. */
export function withJobTerms<T extends EkPriced>(change: T, job: EkPriced): T {
  return { ...change, hourly_rate: change.hourly_rate ?? job.hourly_rate, material_markup_pct: change.material_markup_pct ?? job.material_markup_pct ?? null };
}

export const STATUS_LABEL: Record<EkStatus, string> = {
  utkast: "Utkast",
  skickat: "Väntar på kund",
  godkant: "Godkänt av kund",
  klart: "Klart för fakturering",
};
export const statusLabel = (status: string) => STATUS_LABEL[status as EkStatus] ?? status;

/** Only what the customer has approved counts. */
export const isApproved = (status: string) => status === "godkant" || status === "klart";

export const customerUrl = (origin: string, token: string) => `${origin.replace(/\/$/, "")}/a/${token}`;

export function smsText(input: { kind: "avtal" | "tillagg"; firmName: string; customerName: string; url: string }): string {
  const first = input.customerName.trim().split(/\s+/)[0] ?? "";
  const from = input.firmName.trim() || "Din hantverkare";
  return `Hej${first ? ` ${first}` : ""}! ${from} har skickat ${input.kind === "avtal" ? "ett avtal" : "ett tillägg"} för jobbet. Läs och godkänn här: ${input.url}`;
}

/** Opens the phone's own SMS app with the text filled in; "?&" is the form both iPhone and Android accept. */
export function smsLink(phone: string, body: string): string {
  return `sms:${phone.replace(/[^\d+]/g, "")}?&body=${encodeURIComponent(body)}`;
}

export type EkBasis = {
  approved: EkItem[];
  fixedTotal: number;
  hasRunning: boolean;
  /** One shared hourly rate, or null when approved items have different rates. */
  hourlyRate: number | null;
  labour: number | null;
  /** Purchase cost of material on running account, including VAT. */
  material: number;
  /** One shared markup, or null when approved items have different markups. */
  markupPct: number | null;
  materialMarkup: number | null;
  /** Material part of the approved fixed prices: never part of the ROT basis. */
  fixedMaterial: number;
  total: number | null;
};

/** Invoice basis: approved fixed prices plus, for running account, total hours × rate and material at cost with the agreed markup. */
export function invoiceBasis(job: EkItem, changes: EkItem[], totalHours: number | null, materialTotal: number | null): EkBasis {
  const approved = [job, ...changes].filter(item => isApproved(item.status));
  const fixedTotal = approved.filter(i => i.price_model === "fast").reduce((sum, i) => sum + (i.fixed_price ?? 0), 0);
  const running = approved.filter(i => i.price_model === "lopande");
  const rates = [...new Set(running.map(i => i.hourly_rate ?? job.hourly_rate).filter((r): r is number => r != null))];
  const hourlyRate = rates.length === 1 ? rates[0] ?? null : null;
  const hasRunning = running.length > 0;
  const labour = hasRunning && hourlyRate != null && totalHours != null ? Math.round(totalHours * hourlyRate) : null;
  const material = hasRunning ? materialTotal ?? 0 : 0;
  const markups = [...new Set(running.map(i => i.material_markup_pct ?? job.material_markup_pct ?? 0))];
  const markupPct = markups.length === 1 ? markups[0] ?? 0 : null;
  const materialMarkup = markupPct != null ? Math.round(material * markupPct / 100) : material === 0 ? 0 : null;
  const fixedMaterial = approved.filter(i => i.price_model === "fast").reduce((sum, i) => sum + (i.material_price ?? 0), 0);
  const total = hasRunning ? (labour != null && materialMarkup != null ? fixedTotal + labour + material + materialMarkup : null) : fixedTotal;
  return { approved, fixedTotal, hasRunning, hourlyRate, labour, material, markupPct, materialMarkup, fixedMaterial, total };
}

/** Swedish personal identity number as ÅÅÅÅMMDD-NNNN, or null when it cannot be one. */
export function normalizePnr(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (digits.length !== 12) return null;
  const month = Number(digits.slice(4, 6));
  const day = Number(digits.slice(6, 8));
  if (!/^(19|20)/.test(digits) || month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${digits.slice(0, 8)}-${digits.slice(8)}`;
}

export const maskPnr = (pnr: string) => `${pnr.slice(0, 8)}-••••`;

/**
 * The firm's organisation number, kept only when it is a company number. A sole trader's number is their
 * personal identity number, which the service does not need and therefore never stores or shows.
 */
export function companyOrgNr(input: string | null | undefined): string {
  const pe = toPeOrgNr(input);
  if (!pe?.startsWith("16")) return "";
  const ten = pe.slice(-10);
  const formatted = `${ten.slice(0, 6)}-${ten.slice(6)}`;
  return /^\d{2}[2-9]\d{3}-\d{4}$/.test(formatted) ? formatted : "";
}

/** Fixed price from estimated hours × hourly rate plus material; null until hours and rate are given. */
export function estimatePrice(input: { hours: number | null; rate: number | null; material: number | null }): { labour: number; material: number; total: number } | null {
  if (input.hours == null || input.rate == null || input.hours <= 0 || input.rate <= 0) return null;
  const labour = Math.round(input.hours * input.rate);
  const material = Math.max(0, Math.round(input.material ?? 0));
  return { labour, material, total: labour + material };
}

/** Preliminary only: the customer's own room for the deduction decides, so this is shown to the craftsman as a hint. */
export const ROT_SHARE = 0.3;
export const ROT_MAX_PER_PERSON = 50_000;
export function afterRot(estimate: { labour: number; total: number }): number {
  return estimate.total - Math.min(Math.round(estimate.labour * ROT_SHARE), ROT_MAX_PER_PERSON);
}

/** Voice input caps: per job (or unsaved draft) and per person and day, plus the longest recording. */
export const EK_VOICE_PER_JOB = 3;
export const EK_VOICE_PER_DAY = 30;
export const EK_VOICE_MAX_SECONDS = 60;
export function voiceUsesLeft(usedOnJob: number, usedToday: number): number {
  return Math.max(0, Math.min(EK_VOICE_PER_JOB - usedOnJob, EK_VOICE_PER_DAY - usedToday));
}
