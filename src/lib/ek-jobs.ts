/** Browser-safe rules for Entreprenadkoll: prices, statuses, the customer SMS and the invoice basis. */
export type EkPriceModel = "fast" | "lopande";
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
