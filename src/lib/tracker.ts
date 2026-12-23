import { supabase } from "@/integrations/supabase/client";
import { trackPageViewServer } from "@/lib/tracking.functions";
import { notifyRevisitWithoutProject } from "@/lib/revisit-reminder.functions";
import { createVisibleClock } from "@/lib/visitor-time";
import { scrollPercent } from "@/lib/visitor-scroll";
import { leadRefFromLocation } from "@/lib/warm-leads";

const REVISIT_KEY = "bl_revisit_nudge";

/**
 * Registrerad men aldrig aktiverat projekt och återvänder till sajten?
 * Skicka aktiveringspåminnelsen igen. Max en gång per session; servern
 * spärrar dessutom till var 14:e dag och max tre gånger totalt.
 */
async function maybeNudgeRevisit(path: string) {
  try {
    if (path.startsWith("/projects") || path.startsWith("/projekt")) return;
    if (sessionStorage.getItem(REVISIT_KEY)) return;
    sessionStorage.setItem(REVISIT_KEY, "1");
  } catch {
    return;
  }
  try {
    await notifyRevisitWithoutProject({ data: undefined });
  } catch {
    // tyst — påminnelser får aldrig störa besöket
  }
}


const SESSION_KEY = "bl_session_id";
const VISITOR_KEY = "bl_visitor_id";
const SESSION_TTL_MS = 30 * 60 * 1000;

function uuid() {
  return (crypto as any).randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function getVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_KEY);
    if (existing) return existing;
    const v = uuid();
    localStorage.setItem(VISITOR_KEY, v);
    return v;
  } catch {
    return "anon";
  }
}

// Sessionen delas mellan flikar (localStorage) så att en länk som öppnas
// i flera flikar/förhandsvisningar inte räknas som flera sessioner.
function getSessionId(): string {
  try {
    const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
    const now = Date.now();
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.ts && now - parsed.ts < SESSION_TTL_MS) {
        parsed.ts = now;
        localStorage.setItem(SESSION_KEY, JSON.stringify(parsed));
        return parsed.id;
      }
    }
    const id = uuid();
    localStorage.setItem(SESSION_KEY, JSON.stringify({ id, ts: now }));
    return id;
  } catch {
    return "anon";
  }
}

async function getUserId(): Promise<string | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.user?.id ?? null;
  } catch {
    return null;
  }
}

function shouldSkip(path: string): boolean {
  if (path.startsWith("/admin") || path.startsWith("/api")) return true;
  // In-/utcheckning av personal räknas inte som besöksstatistik
  if (path.startsWith("/checkin")) return true;
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    // Exkludera trafik från Lovable preview/editor och Stripe-domäner
    if (
      host.endsWith("lovable.app") ||
      host.endsWith("lovable.dev") ||
      host.includes("lovableproject.com") ||
      host.includes("stripe.com")
    ) {
      return true;
    }
    // Exkludera om sidan körs i en iframe (Lovable-editor/preview)
    try {
      if (window.self !== window.top) return true;
    } catch {
      return true;
    }
    // Opt-out per device via localStorage (sätt med ?notrack=1, ta bort med ?notrack=0)
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("notrack") === "1") {
        localStorage.setItem("bl_no_track", "1");
      } else if (params.get("notrack") === "0") {
        localStorage.removeItem("bl_no_track");
      }
      if (localStorage.getItem("bl_no_track") === "1") return true;
    } catch {
      // ignorera
    }
    // Returning from Google or Stripe is still a real site visit.
  }
  return false;
}

function getPlatform(): "app" | "web" {
  try {
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      window.matchMedia?.("(display-mode: fullscreen)").matches ||
      window.matchMedia?.("(display-mode: minimal-ui)").matches ||
      (navigator as any).standalone === true;
    return standalone ? "app" : "web";
  } catch {
    return "web";
  }
}

let lastTrackedPath = "";

type TimedPage = {
  path: string; pageId: string; sessionId: string; visitorId: string;
  clock: ReturnType<typeof createVisibleClock>; sentMs: number;
  userId: string | null; token: string | null;
  maxScroll: number; sentScroll: number; measureFrom: number;
};
let timedPage: TimedPage | null = null;
let timeTrackingInitialized = false;

/** Records the deepest point seen; skipped while the previous page's layout or scroll may linger after navigation. */
function measureScroll() {
  const page = timedPage;
  if (!page || page.path !== window.location.pathname || performance.now() < page.measureFrom) return;
  const doc = document.documentElement;
  const pct = scrollPercent(window.scrollY, window.innerHeight, Math.max(doc.scrollHeight, document.body?.scrollHeight ?? 0));
  if (pct > page.maxScroll) page.maxScroll = pct;
}

let scrollFrame = 0;
function onScroll() {
  if (scrollFrame) return;
  scrollFrame = window.requestAnimationFrame(() => { scrollFrame = 0; measureScroll(); });
}

function flushPageTime(visible = document.visibilityState === "visible") {
  const page = timedPage;
  if (!page) return;
  if (visible) measureScroll();
  const activeMs = Math.round(page.clock.sample(performance.now(), visible));
  if (activeMs === page.sentMs && page.maxScroll === page.sentScroll) return;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const url = import.meta.env.VITE_SUPABASE_URL;
  if (!key || !url) return;
  page.sentMs = activeMs;
  page.sentScroll = page.maxScroll;
  // Keep the final checkpoint alive during external navigation or closing the tab.
  void fetch(`${url}/rest/v1/page_events`, {
    method: "POST", keepalive: true,
    headers: { apikey: key, Authorization: `Bearer ${page.token ?? key}`, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({
      path: page.path, event_name: "page_time", target: null,
      meta: { page_id: page.pageId, active_ms: activeMs, scroll_pct: page.maxScroll },
      session_id: page.sessionId, visitor_id: page.visitorId,
      platform: getPlatform(), user_id: page.userId,
      site: /restaurangboken\.se/i.test(window.location.hostname) ? "personalloggen" : /pizz(a|eria)registret\.se/i.test(window.location.hostname) ? "pizza" : "byggliggaren",
    }),
  }).then(response => { if (!response.ok && timedPage === page) page.sentMs = -1; })
    .catch(() => { if (timedPage === page) page.sentMs = -1; });
}

function startPageTime(path: string, identityChanged: boolean) {
  if (!timeTrackingInitialized) {
    timeTrackingInitialized = true;
    document.addEventListener("visibilitychange", () => flushPageTime());
    window.addEventListener("pagehide", () => flushPageTime(false));
    window.addEventListener("pageshow", () => flushPageTime());
    window.setInterval(() => flushPageTime(), 10_000);
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  if (!identityChanged || timedPage?.path !== path) {
    flushPageTime(false);
    timedPage = {
      path, pageId: uuid(), sessionId: getSessionId(), visitorId: getVisitorId(),
      clock: createVisibleClock(performance.now(), document.visibilityState === "visible"),
      sentMs: -1, userId: null, token: null,
      maxScroll: 0, sentScroll: 0, measureFrom: performance.now() + 800,
    };
    // Capture what is visible without scrolling once the new page has rendered.
    window.setTimeout(measureScroll, 1000);
  }
  const page = timedPage;
  void supabase.auth.getSession().then(({ data }) => {
    if (!page || timedPage !== page) return;
    page.userId = data.session?.user.id ?? null;
    page.token = data.session?.access_token ?? null;
    flushPageTime();
  });
}

const LANDING_KEY = "bl_landing_logged";

/** Loggar kampanj-/sökordsdata (UTM, gclid, referrer) en gång per session. */
const FLYER_KEY = "bl_source_flyer";

/** Besökare vars första sida är /testa kommer från flygbladsutskicket. */
export function isFlyerVisitor(): boolean {
  try {
    return localStorage.getItem(FLYER_KEY) === "1";
  } catch {
    return false;
  }
}

async function trackLanding(path: string) {
  try {
    if (sessionStorage.getItem(LANDING_KEY)) return;
    sessionStorage.setItem(LANDING_KEY, "1");
  } catch {
    return;
  }
  const params = new URLSearchParams(window.location.search);
  const meta: Record<string, unknown> = {
    landing_path: path,
    referrer: document.referrer || null,
  };
  if (path === "/testa" || path.startsWith("/testa/")) {
    meta.source = "flyer";
    try {
      localStorage.setItem(FLYER_KEY, "1");
    } catch {
      // ignorera
    }
  }
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "gbraid", "wbraid", "fbclid", "msclkid"]) {
    const v = params.get(k);
    if (v) meta[k] = v;
  }
  await supabase.from("page_events").insert({
    path,
    event_name: "landing",
    target: null,
    meta: meta as any,
    session_id: getSessionId(),
    visitor_id: getVisitorId(),
    platform: getPlatform(),
    site: /restaurangboken\.se/i.test(window.location.hostname) ? "personalloggen" : /pizz(a|eria)registret\.se/i.test(window.location.hostname) ? "pizza" : "byggliggaren",
    user_id: await getUserId(),
  } as any);
}

const LEAD_REF_KEY = "bl_lead_ref";

/** Besök via en länk i ett utskick: sparar vilket mejl det gällde, en gång per session, så att superadmin ser vilka mottagare som visat intresse. */
function trackLeadRef() {
  const ref = leadRefFromLocation(window.location.pathname, window.location.search);
  if (!ref) return;
  const mark = `${ref.kind}:${ref.value}`;
  try {
    if (sessionStorage.getItem(LEAD_REF_KEY) === mark) return;
    sessionStorage.setItem(LEAD_REF_KEY, mark);
  } catch {
    return;
  }
  void trackEvent("lead_visit", undefined, { [ref.kind]: ref.value });
}

export async function trackPageView(path: string, identityChanged = false) {
  if (typeof window === "undefined") return;
  if (shouldSkip(path)) {
    flushPageTime(false);
    timedPage = null;
    lastTrackedPath = "";
    return;
  }
  if (path === lastTrackedPath && !identityChanged) return;
  lastTrackedPath = path;
  startPageTime(path, identityChanged);

  void trackLanding(path);
  trackLeadRef();

  const user_id = await getUserId();
  await trackPageViewServer({
    data: {
      path,
      session_id: getSessionId(),
      visitor_id: getVisitorId(),
      referrer: document.referrer || null,
      user_agent: navigator.userAgent || null,
      platform: getPlatform(),
    site: /restaurangboken\.se/i.test(window.location.hostname) ? "personalloggen" : /pizz(a|eria)registret\.se/i.test(window.location.hostname) ? "pizza" : "byggliggaren",
      user_id,
    },
  });

  if (user_id) void maybeNudgeRevisit(path);
}


export async function trackEvent(eventName: string, target?: string, meta?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  if (shouldSkip(path)) return;
  // Capture attribution before async auth: navigation can change the session/path.
  const session_id = getSessionId();
  const visitor_id = getVisitorId();
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const url = import.meta.env.VITE_SUPABASE_URL;
  if (!key || !url) return;
  const page = timedPage;
  await fetch(`${url}/rest/v1/page_events`, {
    method: "POST", keepalive: true,
    headers: { apikey: key, Authorization: `Bearer ${page?.token ?? key}`, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({
    path,
    event_name: eventName,
    target: target ?? null,
    meta: (meta ?? null) as any,
    session_id,
    visitor_id,
    platform: getPlatform(),
    site: eventName === "film_started" && target === "entreprenadkoll" && (/^(www\.)?entreprenadkoll\.se$/.test(window.location.hostname) || window.location.hostname === "localhost" || /^id-preview--.*\.lovable\.app$/.test(window.location.hostname))
      ? "entreprenadkoll"
      : /restaurangboken\.se/i.test(window.location.hostname) ? "personalloggen" : /pizz(a|eria)registret\.se/i.test(window.location.hostname) ? "pizza" : "byggliggaren",
    user_id: page?.userId ?? null,
    }),
  }).catch(() => undefined);
}


export function initClickTracking() {
  if (typeof window === "undefined") return;
  if ((window as any).__bl_click_init) return;
  (window as any).__bl_click_init = true;

  document.addEventListener("click", (e) => {
    const el = (e.target as HTMLElement | null)?.closest("a,button,[role=button]") as HTMLElement | null;
    if (!el) return;
    const path = window.location.pathname;
    if (shouldSkip(path)) return;
    const label =
      el.getAttribute("aria-label") ||
      (el as HTMLAnchorElement).innerText?.trim().slice(0, 80) ||
      el.tagName.toLowerCase();
    const href = (el as HTMLAnchorElement).href || null;
    void trackEvent("click", label, href ? { href } : undefined);
  }, { capture: true });
}


declare global {
  interface Window {
    __lovableEvents?: {
      track?: (event: string, properties?: Record<string, unknown>) => string | null;
    };
  }
}
