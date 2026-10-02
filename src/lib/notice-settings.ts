/** Inställningar för popup-notiser till kunder. Styrs från Admin → Notiser. */
export type NoticeSettings = {
  review: { enabled: boolean; min_days: number; min_events: number };
  compliance: { enabled: boolean; min_days_since_payment: number };
  stale_checkin: { enabled: boolean; min_days_since_payment: number; threshold_hours: number };
  price_hike: { enabled: boolean };
  coupon: { enabled: boolean };
};

export const DEFAULT_NOTICE_SETTINGS: NoticeSettings = {
  review: { enabled: true, min_days: 25, min_events: 15 },
  compliance: { enabled: true, min_days_since_payment: 14 },
  stale_checkin: { enabled: true, min_days_since_payment: 14, threshold_hours: 16 },
  price_hike: { enabled: true },
  coupon: { enabled: true },
};

export const NOTICE_LABELS: Record<string, string> = {
  review: "Nöjd med Byggliggaren? (recension)",
  review_worker: "Recension (arbetare vid incheckning)",
  compliance: "Uppgifter saknas (org.nr, personnummer m.m.)",
  stale_checkin: "Personer kvar incheckade",
  price_hike: "Uppdaterat pris",
  coupon: "Kupongerbjudande till besökare (popup)",
};

export const EVENT_LABELS: Record<string, string> = {
  shown: "Visad",
  cta: "Klickade på knappen",
  later: "Senare",
  dismiss: "Stängde",
  optout: "Vill inte ha fler",
};

function num(v: unknown, d: number) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : d;
}
function bool(v: unknown, d: boolean) {
  return typeof v === "boolean" ? v : d;
}

export function normalizeNoticeSettings(raw: any): NoticeSettings {
  const d = DEFAULT_NOTICE_SETTINGS;
  const r = raw ?? {};
  return {
    review: {
      enabled: bool(r.review?.enabled, d.review.enabled),
      min_days: num(r.review?.min_days, d.review.min_days),
      min_events: num(r.review?.min_events, d.review.min_events),
    },
    compliance: {
      enabled: bool(r.compliance?.enabled, d.compliance.enabled),
      min_days_since_payment: num(r.compliance?.min_days_since_payment, d.compliance.min_days_since_payment),
    },
    stale_checkin: {
      enabled: bool(r.stale_checkin?.enabled, d.stale_checkin.enabled),
      min_days_since_payment: num(r.stale_checkin?.min_days_since_payment, d.stale_checkin.min_days_since_payment),
      threshold_hours: Math.max(1, num(r.stale_checkin?.threshold_hours, d.stale_checkin.threshold_hours)),
    },
    price_hike: { enabled: bool(r.price_hike?.enabled, d.price_hike.enabled) },
    coupon: { enabled: bool(r.coupon?.enabled, d.coupon.enabled) },
  };
}
