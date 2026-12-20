/** Browser-safe rules for the mail a craftsman gets when the customer approves an agreement or an addition. */
import { formatKr, type EkPriced } from "./ek-jobs";

export const EK_APPROVAL_TEMPLATE = "ek-job-approved";
/** Only a fresh approval is announced, so an old customer link can never trigger a late mail. */
export const EK_APPROVAL_NOTICE_HOURS = 24;

export function approvalIsFresh(approvedAt: string | null | undefined, now: Date): boolean {
  if (!approvedAt) return false;
  const at = new Date(approvedAt).getTime();
  return Number.isFinite(at) && now.getTime() - at >= 0 && now.getTime() - at <= EK_APPROVAL_NOTICE_HOURS * 3_600_000;
}

/** The price in one short line; the full terms stay in the agreement. */
export function approvalPrice(item: EkPriced): string {
  if (item.price_model === "lopande") return `Löpande räkning${item.hourly_rate != null ? `, ${formatKr(item.hourly_rate)}/timme inkl. moms` : ""}`;
  return item.fixed_price != null ? `Fast pris ${formatKr(item.fixed_price)} inkl. moms` : "Fast pris";
}

export type EkApprovalNotice = { kind: "avtal" | "tillagg"; customerName: string; address: string; price: string; jobUrl: string };

export function approvalHeading(input: Pick<EkApprovalNotice, "kind" | "customerName">): string {
  const who = input.customerName.trim() || "Kunden";
  return `${who} har godkänt ${input.kind === "avtal" ? "avtalet" : "tillägget"}`;
}
