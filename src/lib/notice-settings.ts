/** Inställningar för popup-notiser. Styrs från Admin → Notiser. Webbläsarsäker (används av både klient och server). */

export type NoticeSite = "byggliggaren" | "personalloggen" | "entreprenadkoll" | "pizza";

/** Sajterna som styrs i superadmin. Pizzaregistret finns kvar som värde i äldre data men visar aldrig några popuper. */
export const NOTICE_SITES: { id: NoticeSite; label: string }[] = [
  { id: "byggliggaren", label: "Byggliggaren" },
  { id: "personalloggen", label: "Restaurangboken" },
  { id: "entreprenadkoll", label: "Entreprenadkoll" },
];

/** Var popupen visas: i webbläsaren (även sparad hemskärmsapp), i butiksappen eller båda. */
export type NoticePlatform = "web" | "app" | "both";
export type NoticeDevice = Exclude<NoticePlatform, "both">;
export const NOTICE_PLATFORMS: { id: NoticePlatform; label: string }[] = [
  { id: "both", label: "Båda" },
  { id: "web", label: "Webb" },
  { id: "app", label: "App" },
];
export const noticeDevice = (v: unknown): NoticeDevice | null => (v === "web" || v === "app" ? v : null);

/** Gemensamma regler för varje popup. */
export type NoticeCommon = {
  enabled: boolean;
  sites: Record<NoticeSite, boolean>;
  platform: NoticePlatform;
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
  /** Egna värden för en sajt. Det som inte anges här följer värdena ovan. */
  per_site?: Partial<Record<NoticeSite, NoticeSiteOverride>>;
};

/** Det som kan skilja mellan sajterna för samma popup. Av/på per sajt ligger i `sites`. */
export type NoticeSiteOverride = {
  platform?: NoticePlatform;
  starts_on?: string | null;
  ends_on?: string | null;
  later_days?: number;
  optout_days?: number;
  max_shows?: number;
  min_days?: number;
  min_events?: number;
  min_days_since_payment?: number;
  threshold_hours?: number;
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
  store_notice: NoticeCommon;
  contact_reminder: NoticeCommon;
  coupon: { enabled: boolean; sites: Record<NoticeSite, boolean> };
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
  /** Utgången popup: visas aldrig och går inte att slå på, men äldre svar finns kvar i historiken. */
  retired?: true;
  /** Diskret rad som bara stängs i enheten: inga regler för påminnelse, avböjande eller max antal. */
  simple?: true;
  /** Finns bara på en plats; valet Webb/App/Båda är låst. */
  platformFixed?: NoticePlatform;
};

const ALL: NoticeSite[] = ["byggliggaren", "personalloggen"];

/** Sajter där besökspopupen med rabattkod finns. */
export const COUPON_NOTICE_SITES: NoticeSite[] = ["byggliggaren", "personalloggen"];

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
    retired: true,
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
    retired: true,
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
    retired: true,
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
    retired: true,
  },
  {
    id: "store_notice",
    label: "Butikstips i gamla webbappen",
    kind: "Info",
    audience: "Alla i mobilen",
    trigger: "Byggliggarens sparade hemskärmsapp, vid inloggning och i projektlistan. Länkar till App Store och Google Play.",
    buttons: "Hämta i App Store · Hämta på Google Play · Stäng",
    allowedSites: ["byggliggaren"],
    afterCta: "done",
    hasLater: false,
    hasOptout: false,
    perAccount: false,
    simple: true,
    platformFixed: "web",
  },
  {
    id: "contact_reminder",
    label: "Påminnelse om e-postadress",
    kind: "Info",
    audience: "Inloggade kunder",
    trigger: "Kontot har en dold Apple-adress och saknar egen kontaktadress.",
    buttons: "Lägg till en e-postadress · Stäng",
    allowedSites: ["byggliggaren", "personalloggen", "entreprenadkoll"],
    afterCta: "done",
    hasLater: false,
    hasOptout: false,
    perAccount: false,
    simple: true,
  },
];

/** Popuperna som går att styra i dag, utan de utgångna. */
export const ACTIVE_NOTICE_CATALOG: NoticeMeta[] = NOTICE_CATALOG.filter((m) => !m.retired);

export function noticeMeta(id: ManagedNoticeId): NoticeMeta {
  return NOTICE_CATALOG.find((m) => m.id === id)!;
}

function sites(...on: NoticeSite[]): Record<NoticeSite, boolean> {
  return { byggliggaren: on.includes("byggliggaren"), personalloggen: on.includes("personalloggen"), entreprenadkoll: on.includes("entreprenadkoll"), pizza: false };
}

function common(on: NoticeSite[], later_days: number, extra: Partial<NoticeCommon> = {}): NoticeCommon {
  return { enabled: true, sites: sites(...on), platform: "both", starts_on: null, ends_on: null, later_days, optout_days: 0, max_shows: 0, ...extra };
}

export const DEFAULT_NOTICE_SETTINGS: NoticeSettings = {
  // Lansering av UE-kontrollen: två veckor, högst tre visningar per kund.
  ue_check: common(["byggliggaren"], 2, { enabled: false, starts_on: "2026-11-20", ends_on: "2026-12-04", max_shows: 3 }),
  welcome: common(["byggliggaren"], 0, { enabled: false }),
  compliance: { ...common(ALL, 3), min_days_since_payment: 14 },
  stale_checkin: { ...common(ALL, 30), min_days_since_payment: 14, threshold_hours: 16 },
  // Recensionslänken går till Byggliggarens Google-sida, därför bara Byggliggaren från start.
  review: { ...common(["byggliggaren"], 21), min_days: 25, min_events: 15 },
  price_hike: common(["byggliggaren"], 0, { enabled: false }),
  review_worker: { ...common(["byggliggaren"], 21), min_days: 25, min_events: 15 },
  install_app: common(ALL, 14, { enabled: false }),
  store_notice: common(["byggliggaren"], 0, { platform: "web" }),
  contact_reminder: common(["byggliggaren", "personalloggen", "entreprenadkoll"], 0),
  coupon: { enabled: true, sites: { byggliggaren: true, personalloggen: true, entreprenadkoll: true, pizza: true } },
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

const isPlatform = (v: unknown): v is NoticePlatform => v === "web" || v === "app" || v === "both";
const SITE_NUMBER_KEYS = ["later_days", "optout_days", "max_shows", "min_days", "min_events", "min_days_since_payment", "threshold_hours"] as const;

/** Popupens inställningar så som de gäller på en viss sajt: sajtens egna värden går före de gemensamma. */
export function noticeForSite<K extends ManagedNoticeId>(settings: NoticeSettings, id: K, site: NoticeSite): NoticeSettings[K] {
  const cfg = settings[id];
  return { ...cfg, ...(cfg.per_site?.[site] ?? {}) };
}

/** Om popupen är påslagen på sajten (period och svar prövas separat). */
export function noticeOnForSite(cfg: { enabled: boolean; sites: Record<NoticeSite, boolean> }, site: NoticeSite): boolean {
  return cfg.enabled && !!cfg.sites[site];
}

/** Slår av eller på en popup för en enda sajt utan att röra de andra sajterna. */
export function setNoticeSiteEnabled<T extends { enabled: boolean; sites: Record<NoticeSite, boolean> }>(cfg: T, site: NoticeSite, on: boolean): T {
  if (!on) return { ...cfg, sites: { ...cfg.sites, [site]: false } };
  // Var popupen helt avstängd får inte de andra sajterna följa med på köpet.
  const sites = cfg.enabled ? { ...cfg.sites, [site]: true } : { byggliggaren: false, personalloggen: false, entreprenadkoll: false, pizza: false, [site]: true };
  return { ...cfg, enabled: true, sites };
}

/** Ändrar ett värde för en enda sajt; övriga sajter behåller sina. */
export function patchNoticeSite<T extends NoticeCommon>(cfg: T, site: NoticeSite, patch: NoticeSiteOverride): T {
  return { ...cfg, per_site: { ...cfg.per_site, [site]: { ...cfg.per_site?.[site], ...patch } } };
}

function normalizeCommon(id: ManagedNoticeId, raw: any): NoticeCommon {
  const d = DEFAULT_NOTICE_SETTINGS[id];
  const meta = noticeMeta(id);
  const allowed = meta.allowedSites;
  const r = raw ?? {};
  const s = sites();
  for (const { id: site } of NOTICE_SITES) {
    s[site] = allowed.includes(site) && bool(r.sites?.[site], d.sites[site]);
  }
  const platform: NoticePlatform = meta.platformFixed ?? (isPlatform(r.platform) ? r.platform : d.platform);
  const per_site: Partial<Record<NoticeSite, NoticeSiteOverride>> = {};
  for (const { id: site } of NOTICE_SITES) {
    const o = r.per_site?.[site];
    if (!allowed.includes(site) || !o || typeof o !== "object") continue;
    const out: NoticeSiteOverride = {};
    if (!meta.platformFixed && isPlatform(o.platform)) out.platform = o.platform;
    if ("starts_on" in o) out.starts_on = date(o.starts_on, null);
    if ("ends_on" in o) out.ends_on = date(o.ends_on, null);
    for (const key of SITE_NUMBER_KEYS) {
      // Bara fält som popupen faktiskt har får ett eget värde per sajt.
      if (o[key] === undefined || !(key in d)) continue;
      const n = num(o[key], -1, key === "max_shows" ? 100 : 3650);
      if (n >= 0) out[key] = key === "threshold_hours" ? Math.max(1, n) : n;
    }
    if (Object.keys(out).length > 0) per_site[site] = out;
  }
  return {
    per_site,
    enabled: !meta.retired && bool(r.enabled, d.enabled),
    sites: s,
    platform,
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
    store_notice: normalizeCommon("store_notice", r.store_notice),
    contact_reminder: normalizeCommon("contact_reminder", r.contact_reminder),
    coupon: {
      enabled: bool(r.coupon?.enabled, d.coupon.enabled),
      sites: {
        byggliggaren: bool(r.coupon?.sites?.byggliggaren, true),
        personalloggen: bool(r.coupon?.sites?.personalloggen, true),
        entreprenadkoll: bool(r.coupon?.sites?.entreprenadkoll, true),
        pizza: bool(r.coupon?.sites?.pizza, true),
      },
    },
  };
}
