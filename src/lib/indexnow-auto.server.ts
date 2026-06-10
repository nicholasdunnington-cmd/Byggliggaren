import { BLOG_POSTS } from "@/lib/blog-posts";

const INDEXNOW_KEY = "60ad7c0dc6764558b86ef943f7879b12";
const HOST = "byggliggaren.com";
const BASE_URL = `https://${HOST}`;
const FRESH_DAYS = 7;

// Track URLs already pinged in this server instance to avoid duplicate
// submissions on every request. Resets on cold start (which is fine — IndexNow
// tolerates re-submission, this just reduces noise).
const pinged = new Set<string>();
let inFlight: Promise<void> | null = null;

function freshPostUrls(now: Date): string[] {
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - FRESH_DAYS);
  return BLOG_POSTS.filter((p) => {
    const d = new Date(p.date);
    return !Number.isNaN(d.getTime()) && d >= cutoff && d <= now;
  }).map((p) => `${BASE_URL}/blogg/${p.slug}`);
}

async function submit(urlList: string[]) {
  const payload = {
    host: HOST,
    key: INDEXNOW_KEY,
    keyLocation: `${BASE_URL}/${INDEXNOW_KEY}.txt`,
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
export function maybePingFreshPosts(): void {
  if (inFlight) return;
  const urls = freshPostUrls(new Date()).filter((u) => !pinged.has(u));
  if (urls.length === 0) return;
  inFlight = submit(urls).finally(() => {
    inFlight = null;
  });
}
