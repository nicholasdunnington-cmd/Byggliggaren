import { supabase } from "@/integrations/supabase/client";
import { trackPageViewServer } from "@/lib/tracking.functions";
import { notifyRevisitWithoutProject } from "@/lib/revisit-reminder.functions";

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
    // Exkludera referrer från Stripe eller Google-inloggning
    // OBS: lovable.dev/lovable.app behålls så att besök från Lovable Directory
    // räknas och kan flaggas som egen källa i statistiken.
    try {
      if (document.referrer) {
        const refHost = new URL(document.referrer).hostname;
        if (
          refHost.includes("stripe.com") ||
          refHost.includes("accounts.google")
        ) return true;
      }
    } catch {
      // ignorera
    }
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

export async function trackPageView(path: string) {
  if (typeof window === "undefined") return;
  if (shouldSkip(path)) return;
  if (path === lastTrackedPath) return;
  lastTrackedPath = path;

  void trackLanding(path);

  const user_id = await getUserId();
  void trackPageViewServer({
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
  const user_id = await getUserId();
  await supabase.from("page_events").insert({
    path,
    event_name: eventName,
    target: target ?? null,
    meta: (meta ?? null) as any,
    session_id: getSessionId(),
    visitor_id: getVisitorId(),
    platform: getPlatform(),
    site: /restaurangboken\.se/i.test(window.location.hostname) ? "personalloggen" : /pizz(a|eria)registret\.se/i.test(window.location.hostname) ? "pizza" : "byggliggaren",
    user_id,
  } as any);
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
