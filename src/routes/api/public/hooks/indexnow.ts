import { authorizeScheduledHook } from "@/lib/scheduled-hook.server";
import { createFileRoute } from "@tanstack/react-router";
import { BLOG_POSTS } from "@/lib/blog-posts";

const INDEXNOW_KEY = "60ad7c0dc6764558b86ef943f7879b12";
const HOST = "byggliggaren.com";
const BASE_URL = `https://${HOST}`;
const RECENT_DAYS = 14;

// Kärnsidor som pingas varje körning (fångar uppdateringar)
const CORE_PATHS = [
  "/",
  "/personalliggare",
  "/personalliggare-bygg",
  "/elektronisk-personalliggare",
  "/elektronisk-personalliggare-bygg",
  "/elektronisk-personalliggare-byggbranschen",
  "/entreprenaddagbok",
  "/skyddsrond",
  "/fastighetsbolag",
  "/personalliggare-app",
  "/personalliggare-system",
  "/personalliggare-rot",
  "/personalliggare-mark-anlaggning",
  "/personalliggare-elektriker",
  "/personalliggare-vvs",
  "/personalliggare-brf",
  "/personalliggare-snickare",
  "/personalliggare-malare",
  "/personalliggare-plattsattare",
  "/personalliggare-taklaggare",
  "/personalliggare-rivning",
  "/personalliggare-markarbeten",
  "/personalliggare-fasad",
  "/digital-personalliggare",
  "/funktion",
  "/krav",
  "/pris",
  "/fortnox",
  "/gdpr",
  "/terms",
  "/behover-jag-personalliggare",
  "/blogg",
  "/om-oss",
  "/personalliggare-for",
  "/personalliggare-for/restaurang",
  "/personalliggare-for/frisor",
  "/personalliggare-for/fordonsservice",
  "/personalliggare-for/livsmedelsgrossist",
  "/personalliggare-for/tvatteri",
];

function recentBlogUrls(now: Date): string[] {
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - RECENT_DAYS);
  return BLOG_POSTS.filter((p) => {
    const d = new Date(p.date);
    return !Number.isNaN(d.getTime()) && d >= cutoff;
  }).map((p) => `${BASE_URL}/blogg/${p.slug}`);
}

async function submitToIndexNow(urlList: string[]) {
  const payload = {
    host: HOST,
    key: INDEXNOW_KEY,
    keyLocation: `${BASE_URL}/${INDEXNOW_KEY}.txt`,
    urlList,
  };
  const res = await fetch("https://api.indexnow.org/IndexNow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });
  return { status: res.status, ok: res.ok, body: await res.text().catch(() => "") };
}

/**
 * IndexNow-ping. POST körs av pg_cron dagligen och skickar URL:er
 * för nyligen publicerade blogginlägg + kärnsidor till Bing/Yandex/Seznam.
 * GET returnerar vilka URL:er som skulle skickas (för manuell kontroll).
 */
export const Route = createFileRoute("/api/public/hooks/indexnow")({
  server: {
    handlers: {
      GET: async () => {
        const urls = [...CORE_PATHS.map((p) => `${BASE_URL}${p}`), ...recentBlogUrls(new Date())];
        return new Response(JSON.stringify({ wouldSubmit: urls, count: urls.length }, null, 2), {
          headers: { "Content-Type": "application/json" },
        });
      },
      POST: async ({ request }) => {
        const denied = await authorizeScheduledHook(request, "indexnow");
        if (denied) return denied;
        const urls = [
          ...CORE_PATHS.map((p) => `${BASE_URL}${p}`),
          ...recentBlogUrls(new Date()),
        ];

        if (urls.length === 0) {
          return Response.json({ success: true, submitted: 0, message: "Inga URL:er att skicka" });
        }

        try {
          const result = await submitToIndexNow(urls);
          console.log("IndexNow result:", result.status, "submitted:", urls.length);
          return Response.json({
            success: result.ok,
            submitted: urls.length,
            indexnowStatus: result.status,
            indexnowBody: result.body,
            urls,
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          console.error("IndexNow submit failed:", message);
          return new Response(
            JSON.stringify({ success: false, error: message }),
            { status: 500, headers: { "Content-Type": "application/json" } },
          );
        }
      },
    },
  },
});
