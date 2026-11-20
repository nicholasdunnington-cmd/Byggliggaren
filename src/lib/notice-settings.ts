/** Inställningar för popup-notiser. Styrs från Admin → Notiser. Webbläsarsäker (används av både klient och server). */

export type NoticeSite = "byggliggaren" | "personalloggen" | "pizza";

export const NOTICE_SITES: { id: NoticeSite; label: string }[] = [
  { id: "byggliggaren", label: "Byggliggaren" },
  { id: "personalloggen", label: "Restaurangboken" },
  { id: "pizza", label: "Pizzaregistret" },
];

/** Gemensamma regler för varje popup. */
export type NoticeCommon = {
  enabled: boolean;
  sites: Record<NoticeSite, boolean>;
  /** Första dag (YYYY-MM-DD, svensk tid) popupen får visas. null = direkt. */
  starts_on: string | null;
  /** Sista dag (YYYY-MM-DD, svensk tid). null = tillsvidare. */
  ends_on: string | null;
  /** "Påminn mig senare" eller stängd med krysset: visas igen efter så många dagar. */
  later_days: number;
  /** "Ej intresserad": 0 = visas aldrig igen, annars igen efter så många dagar. */
  optout_days: number;
  /** Visas högst så många gånger per person. 0 = obegränsat. */
  max_shows: number;
};

export type NoticeSettings = {
  ue_check: NoticeCommon;
  welcome: NoticeCommon;
  compliance: NoticeCommon & { min_days_since_payment: number };
  stale_checkin: NoticeCommon & { min_days_since_payment: number; threshold_hours: number };
  review: NoticeCommon & { min_days: number; min_events: number };
  price_hike: NoticeCommon;
  review_worker: NoticeCommon & { min_days: number; min_events: number };
  install_app: NoticeCommon;
  coupon: { enabled: boolean };
};

export type ManagedNoticeId = Exclude<keyof NoticeSettings, "coupon">;

export type NoticeMeta = {
  id: ManagedNoticeId;
  label: string;
  kind: "Nyhet" | "Åtgärd" | "Feedback" | "Info";
  audience: "Inloggade kunder" | "Arbetare vid incheckning" | "Alla i mobilen";
  /** När popupen blir aktuell (utöver reglerna nedan). */
  trigger: string;
  /** Knappar kunden ser. */
  buttons: string;
  /** Sajter där innehållet passar; övriga kan inte slås på. */
  allowedSites: NoticeSite[];
  /** Vad som händer när kunden klickat på huvudknappen. */
  afterCta: "done" | "later";
  hasLater: boolean;
  hasOptout: boolean;
  /** Svaren sparas på kontot (följer med mellan enheter). Annars bara i enheten. */
  perAccount: boolean;
};

const ALL: NoticeSite[] = ["byggliggaren", "personalloggen", "pizza"];

/** I prioritetsordning: visas flera samtidigt vinner den översta (max en popup per inloggning). */
export const NOTICE_CATALOG: NoticeMeta[] = [
  {
    id: "ue_check",
    label: "Nyhet: automatisk UE-kontroll",
    kind: "Nyhet",
    audience: "Inloggade kunder",
    trigger: "Ägare av ett aktivt byggprojekt (inte verkstad).",
    buttons: "Se kontrollen · Påminn mig senare · Ej intresserad",
    allowedSites: ["byggliggaren"],
    afterCta: "done",
    hasLater: true,
    hasOptout: true,
    perAccount: true,
  },
  {
    id: "welcome",
    label: "Välkommen / Nyhet: ID-skanning",
    kind: "Nyhet",
    audience: "Inloggade kunder",
    trigger: "Nya kunder får startstegen, befintliga får nyheten om ID-skanning. En gång per enhet.",
    buttons: "Sätt igång / Uppfattat",
    allowedSites: ["byggliggaren"],
    afterCta: "done",
    hasLater: false,
    hasOptout: false,
    perAccount: true,
  },
  {
    id: "compliance",
    label: "Uppgifter som måste rättas",
    kind: "Åtgärd",
    audience: "Inloggade kunder",
    trigger: "Org.nr, byggherre, huvudentreprenör, Skatteverket-id eller personnummer saknas.",
    buttons: "Komplettera uppgifter · Senare · Skicka inte igen",
    allowedSites: ALL,
    afterCta: "later",
    hasLater: true,
    hasOptout: true,
    perAccount: true,
  },
  {
    id: "stale_checkin",
    label: "Personer kvar incheckade",
    kind: "Åtgärd",
    audience: "Inloggade kunder",
    trigger: "Någon har varit incheckad längre än gränsen nedan.",
    buttons: "Slå på automatisk utcheckning · Senare · Skicka inte igen",
    allowedSites: ALL,
    afterCta: "later",
    hasLater: true,
    hasOptout: true,
    perAccount: true,
  },
  {
    id: "review",
    label: "Gillar du tjänsten? (recension)",
    kind: "Feedback",
    audience: "Inloggade kunder",
    trigger: "Efter ett antal inloggningar eller dagar. Länken går till Byggliggarens Google-sida.",
    buttons: "Ge oss en recension · Senare · Ej intresserad",
    allowedSites: ALL,
    afterCta: "done",
    hasLater: true,
    hasOptout: true,
    perAccount: true,
  },
  {
    id: "price_hike",
    label: "Uppdaterat pris (299 kr)",
    kind: "Info",
    audience: "Inloggade kunder",
    trigger: "Kunder med aktivt projekt som inte läst den ännu.",
    buttons: "Jag har läst",
    allowedSites: ["byggliggaren"],
    afterCta: "done",
    hasLater: false,
    hasOptout: false,
    perAccount: true,
  },
  {
    id: "review_worker",
    label: "Recension (arbetare vid incheckning)",
    kind: "Feedback",
    audience: "Arbetare vid incheckning",
    trigger: "Efter ett antal incheckningar eller dagar.",
    buttons: "Ge oss en recension · Senare · Ej intresserad",
    allowedSites: ALL,
    afterCta: "done",
    hasLater: true,
    hasOptout: true,
    perAccount: false,
  },
  {
    id: "install_app",
    label: "Installera appen",
    kind: "Info",
    audience: "Alla i mobilen",
    trigger: "Mobilbesök i webbläsaren, inte i redan installerad app.",
    buttons: "Installera · Inte nu",
    allowedSites: ALL,
    afterCta: "later",
    hasLater: true,
    hasOptout: false,
    perAccount: false,
  },
];

export function noticeMeta(id: ManagedNoticeId): NoticeMeta {
  return NOTICE_CATALOG.find((m) => m.id === id)!;
}

function sites(...on: NoticeSite[]): Record<NoticeSite, boolean> {
  return { byggliggaren: on.includes("byggliggaren"), personalloggen: on.includes("personalloggen"), pizza: on.includes("pizza") };
}

function common(on: NoticeSite[], later_days: number, extra: Partial<NoticeCommon> = {}): NoticeCommon {
  return { enabled: true, sites: sites(...on), starts_on: null, ends_on: null, later_days, optout_days: 0, max_shows: 0, ...extra };
}

export const DEFAULT_NOTICE_SETTINGS: NoticeSettings = {
  // Lansering av UE-kontrollen: två veckor, högst tre visningar per kund.
  ue_check: common(["byggliggaren"], 2, { starts_on: "2026-11-20", ends_on: "2026-12-04", max_shows: 3 }),
  welcome: common(["byggliggaren"], 0),
  compliance: { ...common(ALL, 3), min_days_since_payment: 14 },
  stale_checkin: { ...common(ALL, 30), min_days_since_payment: 14, threshold_hours: 16 },
  // Recensionslänken går till Byggliggarens Google-sida, därför bara Byggliggaren från start.
  review: { ...common(["byggliggaren"], 21), min_days: 25, min_events: 15 },
  price_hike: common(["byggliggaren"], 0),
  review_worker: { ...common(["byggliggaren"], 21), min_days: 25, min_events: 15 },
  install_app: common(ALL, 14),
  coupon: { enabled: true },
};

export const NOTICE_LABELS: Record<string, string> = {
  ...Object.fromEntries(NOTICE_CATALOG.map((m) => [m.id, m.label])),
  coupon: "Kupongerbjudande till besökare (popup)",
};

export const EVENT_LABELS: Record<string, string> = {
  shown: "Visad",
  cta: "Klickade på knappen",
  later: "Påminn senare",
  dismiss: "Stängde",
  optout: "Ej intresserad",
};

function num(v: unknown, d: number, max = 3650) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.min(max, Math.round(n)) : d;
}
function bool(v: unknown, d: boolean) {
  return typeof v === "boolean" ? v : d;
}
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function date(v: unknown, d: string | null): string | null {
  if (v === null || v === "") return null;
  return typeof v === "string" && DATE_RE.test(v) ? v : d;
}

function normalizeCommon(id: ManagedNoticeId, raw: any): NoticeCommon {
  const d = DEFAULT_NOTICE_SETTINGS[id];
  const allowed = noticeMeta(id).allowedSites;
  const r = raw ?? {};
  const s = {} as Record<NoticeSite, boolean>;
  for (const { id: site } of NOTICE_SITES) {
    s[site] = allowed.includes(site) && bool(r.sites?.[site], d.sites[site]);
  }
  return {
    enabled: bool(r.enabled, d.enabled),
    sites: s,
    starts_on: date(r.starts_on, d.starts_on),
    ends_on: date(r.ends_on, d.ends_on),
    later_days: num(r.later_days, d.later_days),
    optout_days: num(r.optout_days, d.optout_days),
    max_shows: num(r.max_shows, d.max_shows, 100),
  };
}

export function normalizeNoticeSettings(raw: any): NoticeSettings {
  const d = DEFAULT_NOTICE_SETTINGS;
  const r = raw ?? {};
  return {
    ue_check: normalizeCommon("ue_check", r.ue_check),
    welcome: normalizeCommon("welcome", r.welcome),
    compliance: {
      ...normalizeCommon("compliance", r.compliance),
      min_days_since_payment: num(r.compliance?.min_days_since_payment, d.compliance.min_days_since_payment),
    },
    stale_checkin: {
      ...normalizeCommon("stale_checkin", r.stale_checkin),
      min_days_since_payment: num(r.stale_checkin?.min_days_since_payment, d.stale_checkin.min_days_since_payment),
      threshold_hours: Math.max(1, num(r.stale_checkin?.threshold_hours, d.stale_checkin.threshold_hours)),
    },
    review: {
      ...normalizeCommon("review", r.review),
      min_days: num(r.review?.min_days, d.review.min_days),
      min_events: num(r.review?.min_events, d.review.min_events),
    },
    price_hike: normalizeCommon("price_hike", r.price_hike),
    review_worker: {
      // Tidigare delade arbetare recensionens regler: ärv dem tills arbetarnas egna sparas.
      ...normalizeCommon("review_worker", r.review_worker ?? (r.review ? { enabled: r.review.enabled } : undefined)),
      min_days: num(r.review_worker?.min_days ?? r.review?.min_days, d.review_worker.min_days),
      min_events: num(r.review_worker?.min_events ?? r.review?.min_events, d.review_worker.min_events),
    },
    install_app: normalizeCommon("install_app", r.install_app),
    coupon: { enabled: bool(r.coupon?.enabled, d.coupon.enabled) },
  };
}
