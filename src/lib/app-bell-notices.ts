import type { ComplianceGap } from "./compliance-notice.functions";
import type { ManagedNoticeId } from "./notice-settings";

/** Notiser som i Byggliggarens och Restaurangbokens appar hamnar i notisklockan i stället för som popup/banner. */
export const APP_BELL_NOTICE_IDS = ["compliance", "stale_checkin", "contact_reminder"] as const;
export type AppBellNoticeId = (typeof APP_BELL_NOTICE_IDS)[number];

export type StaleCheckinProject = {
  projectId: string;
  projectName: string;
  people: number;
  maxHours: number;
};

export type AppBellItem = {
  id: AppBellNoticeId;
  projectId?: string;
  title: string;
  body: string;
  url: string;
  ctaLabel: string;
  hasOptout: boolean;
};

export function isAppBellBrand(brand: string): boolean {
  return brand === "byggliggaren" || brand === "personalloggen";
}

export function usesBellInApp(id: ManagedNoticeId, brand: string): boolean {
  return isAppBellBrand(brand) && (APP_BELL_NOTICE_IDS as readonly string[]).includes(id);
}

export function shouldShowBellNotices(native: boolean, brand: string, staff: boolean): boolean {
  return native && !staff && isAppBellBrand(brand);
}

function joinSwedish(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} och ${items[items.length - 1]}`;
}

export function formatComplianceBellItem(gaps: ComplianceGap[], brand: string): AppBellItem | null {
  const primary = gaps[0];
  if (!primary) return null;
  const bygg = brand === "byggliggaren";
  const missing = [...primary.missingFields];
  if (primary.missingPersonalNumbers > 0) {
    const role = bygg ? "arbetare" : "medarbetare";
    missing.push(`personnummer på ${primary.missingPersonalNumbers} ${role}`);
  }
  const extra = gaps.length > 1
    ? ` Saknas även i ${gaps.length - 1} andra ${bygg ? "projekt" : "verksamheter"}.`
    : "";
  return {
    id: "compliance",
    projectId: primary.projectId,
    title: "Uppgifter saknas",
    body: `I ${primary.projectName} saknas ${joinSwedish(missing)}.${extra}`,
    url: `/projects/${primary.projectId}`,
    ctaLabel: "Komplettera uppgifter",
    hasOptout: true,
  };
}

export function formatStaleCheckinBellItem(
  projects: StaleCheckinProject[],
  thresholdHours: number,
  brand: string,
): AppBellItem | null {
  const primary = projects[0];
  if (!primary) return null;
  const bygg = brand === "byggliggaren";
  const body = projects.length === 1
    ? `I ${primary.projectName} har ${primary.people} ${primary.people === 1 ? "person" : "personer"} varit incheckade i över ${primary.maxHours} timmar. Slå gärna på automatisk utcheckning.`
    : `I ${projects.length} ${bygg ? "projekt" : "verksamheter"} står personer incheckade i över ${thresholdHours} timmar – längst i ${primary.projectName} (${primary.maxHours} tim).`;
  return {
    id: "stale_checkin",
    projectId: primary.projectId,
    title: "Personer kvar incheckade",
    body,
    url: `/projects/${primary.projectId}/autologout`,
    ctaLabel: "Slå på automatisk utcheckning",
    hasOptout: true,
  };
}

export function formatContactReminderBellItem(): AppBellItem {
  return {
    id: "contact_reminder",
    title: "Lägg till en e-postadress",
    body: "Lägg till en e-postadress så att vi kan kontakta dig.",
    url: "/konto",
    ctaLabel: "Lägg till e-post",
    hasOptout: false,
  };
}