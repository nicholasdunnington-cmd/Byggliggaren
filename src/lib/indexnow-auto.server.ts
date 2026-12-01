import { BLOG_POSTS } from "@/lib/blog-posts";
import { RESTAURANT_GUIDES } from "@/lib/restaurant-guides";
import { STARTUP_GUIDE_PATH, STARTUP_GUIDE_UPDATED } from "@/lib/restaurant-startup-guide";

const INDEXNOW_KEY = "60ad7c0dc6764558b86ef943f7879b12";
const FRESH_DAYS = 7;
// Each brand pings only its own host and posts, so sites stay separate.
const SITES = {
  byggliggaren: { host: "byggliggaren.com", posts: BLOG_POSTS, pages: [{ path: "/", date: "2026-12-01" }, { path: "/personalliggare-bygg", date: "2026-12-01" }, { path: "/elektronisk-personalliggare", date: "2026-12-01" }, { path: "/digital-personalliggare", date: "2026-12-01" }, { path: "/blogg", date: "2026-12-01" }, { path: "/funktion", date: "2026-11-21" }, { path: "/personalliggare", date: "2026-11-21" }, { path: "/llms.txt", date: "2026-11-21" }] as { path: string; date: string }[] },
  personalloggen: { host: "restaurangboken.se", posts: RESTAURANT_GUIDES, pages: [{ path: STARTUP_GUIDE_PATH, date: STARTUP_GUIDE_UPDATED }, { path: "/", date: "2026-11-28" }, { path: "/egenkontroll-restaurang", date: "2026-11-28" }, { path: "/personalliggare-restaurang", date: "2026-11-24" }, { path: "/stampelklocka-restaurang", date: "2026-11-24" }, { path: "/tidrapportering-restaurang", date: "2026-11-24" }, { path: "/personalplanering-restaurang", date: "2026-11-24" }, { path: "/schemalaggning-restaurang", date: "2026-11-24" }, { path: "/ob-restaurang", date: "2026-11-23" }, { path: "/personalliggare-app-restaurang", date: "2026-11-22" }, { path: "/schemamall-restaurang", date: "2026-11-23" }] },
} as const;
type PingSite = keyof typeof SITES;

// Track URLs already pinged in this server instance to avoid duplicate
// submissions on every request. Resets on cold start (which is fine — IndexNow
// tolerates re-submission, this just reduces noise).
const pinged = new Set<string>();
let inFlight: Promise<void> | null = null;

function freshPostUrls(site: PingSite, now: Date): string[] {
  const { host, posts, pages } = SITES[site];
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - FRESH_DAYS);
  const fresh = (date: string) => {
    const d = new Date(date);
    return !Number.isNaN(d.getTime()) && d >= cutoff && d <= now;
  };
  // Updated static pages (e.g. pillar guides) are pinged like fresh posts.
  return [
    ...pages.filter((p) => fresh(p.date)).map((p) => `https://${host}${p.path}`),
    ...posts.filter((p) => fresh(p.date)).map((p) => `https://${host}/blogg/${p.slug}`),
  ];
}

async function submit(site: PingSite, urlList: string[]) {
  const { host } = SITES[site];
  const payload = {
    host,
    key: INDEXNOW_KEY,
    keyLocation: `https://${host}/${INDEXNOW_KEY}.txt`,
    urlList,
  };
  try {
    const res = await fetch("https://api.indexnow.org/IndexNow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
    });
    console.log(`[IndexNow auto] submitted ${urlList.length} url(s), status=${res.status}`);
    if (res.ok) urlList.forEach((u) => pinged.add(u));
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error("[IndexNow auto] submit failed:", msg);
  }
}

/**
 * Fire-and-forget: pings IndexNow for blog posts published within the last
 * FRESH_DAYS that we haven't pinged yet on this server instance. Designed to
 * be called from blog route loaders — never awaited, never throws.
 */
export function maybePingFreshPosts(site: PingSite = "byggliggaren"): void {
  if (inFlight) return;
  const urls = freshPostUrls(site, new Date()).filter((u) => !pinged.has(u));
  if (urls.length === 0) return;
  inFlight = submit(site, urls).finally(() => {
    inFlight = null;
  });
}
