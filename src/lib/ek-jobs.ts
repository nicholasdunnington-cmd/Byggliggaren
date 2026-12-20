/** Browser-safe rules for Entreprenadkoll: prices, statuses, the customer SMS and the invoice basis. */
import { toPeOrgNr } from "@/lib/company-registry";

export type EkPriceModel = "fast" | "lopande";
export type EkHousing = { housing_type: "villa" | "lagenhet"; property_designation: string; apartment_no: string; brf_org_nr: string };

/** Only the chosen dwelling's details belong in the agreement; switching in the form retains both drafts. */
export function housingValues(input: EkHousing): EkHousing {
  return { housing_type: input.housing_type, property_designation: input.housing_type === "villa" ? input.property_designation.trim() : "", apartment_no: input.housing_type === "lagenhet" ? input.apartment_no.trim() : "", brf_org_nr: input.housing_type === "lagenhet" ? input.brf_org_nr.trim() : "" };
}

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

export type EkPriced = { price_model: string; fixed_price: number | null; hourly_rate: number | null };
export type EkItem = EkPriced & { description: string; status: string };

export const formatKr = (amount: number) => `${new Intl.NumberFormat("sv-SE", { maximumFractionDigits: 0 }).format(Math.round(amount)).replace(/\u00a0|\u202f/g, " ")} kr`;

export function priceLine(item: EkPriced): string {
  if (item.price_model === "lopande") return `Löpande räkning: ${item.hourly_rate != null ? `${formatKr(item.hourly_rate)}/timme` : "timpris enligt avtalet"} inkl. moms. Material till självkostnad enligt inköpsunderlag.`;
  return item.fixed_price != null ? `Fast pris: ${formatKr(item.fixed_price)} inkl. moms` : "Fast pris";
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
  material: number;
  total: number | null;
};

/** Invoice basis: approved fixed prices plus, for running account, total hours × rate and material at cost. */
export function invoiceBasis(job: EkItem, changes: EkItem[], totalHours: number | null, materialTotal: number | null): EkBasis {
  const approved = [job, ...changes].filter(item => isApproved(item.status));
  const fixedTotal = approved.filter(i => i.price_model === "fast").reduce((sum, i) => sum + (i.fixed_price ?? 0), 0);
  const running = approved.filter(i => i.price_model === "lopande");
  const rates = [...new Set(running.map(i => i.hourly_rate ?? job.hourly_rate).filter((r): r is number => r != null))];
  const hourlyRate = rates.length === 1 ? rates[0] ?? null : null;
  const hasRunning = running.length > 0;
  const labour = hasRunning && hourlyRate != null && totalHours != null ? Math.round(totalHours * hourlyRate) : null;
  const material = hasRunning ? materialTotal ?? 0 : 0;
  const total = hasRunning ? (labour != null ? fixedTotal + labour + material : null) : fixedTotal;
  return { approved, fixedTotal, hasRunning, hourlyRate, labour, material, total };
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
