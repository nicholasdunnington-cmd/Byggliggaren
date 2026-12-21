import { videoSitemapEntry } from "@/lib/video-seo";
import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { BLOG_POSTS } from "@/lib/blog-posts";
import { RESTAURANT_GUIDES } from "@/lib/restaurant-guides";
import { PIZZA_ARTICLES } from "@/lib/pizza-articles";
import { isEntreprenadkollHost } from "@/lib/entreprenadkoll-host";
import { ekSitemapXml } from "@/lib/entreprenadkoll-seo";

const BASE_URL = "https://byggliggaren.com";

interface SitemapEntry {
  path: string;
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

async function brandPostUrls(site: "pizza" | "personalloggen", origin: string): Promise<string> {
  try {
    const { listAutoPosts } = await import("@/lib/auto-blog.functions");
    const posts = await listAutoPosts({ data: { site } });
    const guides = site === "personalloggen" ? RESTAURANT_GUIDES : [];
    return [...guides, ...posts.filter((post) => !guides.some((guide) => guide.slug === post.slug))].map((p) => `  <url><loc>${origin}/blogg/${p.slug}</loc><lastmod>${p.date}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>\n`).join("");
  } catch {
    return "";
  }
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
        if (isEntreprenadkollHost(host)) {
          // entreprenadkoll.se har en egen sitemap – inga sidor från övriga sajter.
          return new Response(ekSitemapXml(), {
            headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600", Vary: "Host" },
          });
        }
        if (/restaurangboken\.se/i.test(host)) {
          // restaurangboken.se har en egen sitemap – inga Byggliggaren- eller pizzasidor.
          const loggenXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">
  <url><loc>https://restaurangboken.se/</loc><lastmod>2026-12-14</lastmod><changefreq>weekly</changefreq><priority>1.0</priority>${videoSitemapEntry("personalloggen", "/")}</url>
  <url><loc>https://restaurangboken.se/funktion</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>
  <url><loc>https://restaurangboken.se/pris</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>
  <url><loc>https://restaurangboken.se/starta-restaurang</loc><lastmod>2026-11-16</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>
  <url><loc>https://restaurangboken.se/personalliggare-restaurang</loc><lastmod>2026-11-23</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>
  <url><loc>https://restaurangboken.se/stampelklocka-restaurang</loc><lastmod>2026-11-24</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>
  <url><loc>https://restaurangboken.se/schemalaggning-restaurang</loc><lastmod>2026-11-23</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>
  <url><loc>https://restaurangboken.se/egenkontroll-restaurang</loc><lastmod>2026-11-28</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>
  <url><loc>https://restaurangboken.se/tidrapportering-restaurang</loc><lastmod>2026-11-24</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>
  <url><loc>https://restaurangboken.se/personalplanering-restaurang</loc><lastmod>2026-11-24</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>
  <url><loc>https://restaurangboken.se/ob-restaurang</loc><lastmod>2026-11-23</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>
  <url><loc>https://restaurangboken.se/schemamall-restaurang</loc><lastmod>2026-11-23</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>
  <url><loc>https://restaurangboken.se/personalliggare-app-restaurang</loc><lastmod>2026-11-22</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>
  <url><loc>https://restaurangboken.se/kontakt</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>
  <url><loc>https://restaurangboken.se/blogg</loc><changefreq>daily</changefreq><priority>0.8</priority></url>
  <url><loc>https://restaurangboken.se/om-oss</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>
  <url><loc>https://restaurangboken.se/gdpr</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>
  <url><loc>https://restaurangboken.se/terms</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>
${await brandPostUrls("personalloggen", "https://restaurangboken.se")}</urlset>`;
          return new Response(loggenXml, {
            headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600", Vary: "Host" },
          });
        }
        if (/pizza(ria)?registret\.se/i.test(host)) {
          // Pizzaregistret har en egen sitemap – inga Byggliggaren-sidor.
          const pizzaXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://pizzaregistret.se/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>
  <url><loc>https://pizzaregistret.se/funktion</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>
  <url><loc>https://pizzaregistret.se/pris</loc><changefreq>monthly</changefreq><priority>0.8</priority></url>
  <url><loc>https://pizzaregistret.se/blogg</loc><changefreq>daily</changefreq><priority>0.8</priority></url>
  <url><loc>https://pizzaregistret.se/om-oss</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>
  <url><loc>https://pizzaregistret.se/gdpr</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>
  <url><loc>https://pizzaregistret.se/terms</loc><changefreq>monthly</changefreq><priority>0.5</priority></url>
${PIZZA_ARTICLES.map((a) => `  <url><loc>https://pizzaregistret.se${a.path}</loc><changefreq>monthly</changefreq><priority>${a.kind === "topic" ? "0.9" : "0.8"}</priority></url>\n`).join("")}${await brandPostUrls("pizza", "https://pizzaregistret.se")}</urlset>`;
          return new Response(pizzaXml, {
            headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600", Vary: "Host" },
          });
        }
        // Only blog posts carry a real page-specific lastmod. Static marketing
        // pages omit lastmod so crawlers don't see the same generated date on
        // every URL.
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0", lastmod: "2026-12-14" },
          { path: "/behover-jag-personalliggare", changefreq: "weekly", priority: "0.9" },
          { path: "/blogg", changefreq: "weekly", priority: "0.8" },
          { path: "/elektronisk-personalliggare", changefreq: "monthly", priority: "0.9", lastmod: "2026-12-01" },
          { path: "/elektronisk-personalliggare-bygg", changefreq: "monthly", priority: "0.9" },
          { path: "/elektronisk-personalliggare-byggbranschen", changefreq: "monthly", priority: "0.9" },
          { path: "/digital-personalliggare", changefreq: "monthly", priority: "0.9" },
          { path: "/fortnox", changefreq: "monthly", priority: "0.8" },
          { path: "/funktion", changefreq: "monthly", priority: "0.8" },
          { path: "/krav", changefreq: "monthly", priority: "0.8" },
          { path: "/fastighetsbolag", changefreq: "monthly", priority: "0.8" },
          { path: "/entreprenaddagbok", changefreq: "monthly", priority: "0.8", lastmod: "2026-12-03" },
          { path: "/skyddsrond", changefreq: "monthly", priority: "0.8", lastmod: "2026-12-03" },
          { path: "/personalliggare", changefreq: "monthly", priority: "0.8" },
          { path: "/personalliggare-bygg", changefreq: "monthly", priority: "0.9", lastmod: "2026-12-01" },
          { path: "/personalliggare-app", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-system", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-rot", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-mark-anlaggning", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-elektriker", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-vvs", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-snickare", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-malare", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-plattsattare", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-taklaggare", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-fasad", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-rivning", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-markarbeten", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-anlaggning", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-brf", changefreq: "monthly", priority: "0.9" },
          { path: "/personalliggare-for", changefreq: "monthly", priority: "0.8" },
          { path: "/personalliggare-for/restaurang", changefreq: "monthly", priority: "0.8" },
          { path: "/personalliggare-for/frisor", changefreq: "monthly", priority: "0.8" },
          { path: "/personalliggare-for/fordonsservice", changefreq: "monthly", priority: "0.8" },
          { path: "/personalliggare-for/fordonsservice/fordonsverkstad", changefreq: "monthly", priority: "0.7" },
          { path: "/personalliggare-for/fordonsservice/dackverkstad", changefreq: "monthly", priority: "0.7" },
          { path: "/personalliggare-for/fordonsservice/bilvard", changefreq: "monthly", priority: "0.7" },
          { path: "/personalliggare-for/fordonsservice/plat-och-lackverkstad", changefreq: "monthly", priority: "0.7" },
          { path: "/personalliggare-for/livsmedelsgrossist", changefreq: "monthly", priority: "0.8" },
          { path: "/personalliggare-for/tvatteri", changefreq: "monthly", priority: "0.8" },


          { path: "/pris", changefreq: "monthly", priority: "0.9" },
          { path: "/om-oss", changefreq: "monthly", priority: "0.6" },
          { path: "/gdpr", changefreq: "monthly", priority: "0.5" },
          { path: "/terms", changefreq: "monthly", priority: "0.5" },
          
        ];

        // Blog posts
        for (const post of BLOG_POSTS) {
          entries.push({
            path: `/blogg/${post.slug}`,
            changefreq: "monthly",
            priority: "0.7",
            lastmod: post.updatedAt ?? post.date,
          });
        }
        try {
          const { listAutoPosts } = await import("@/lib/auto-blog.functions");
          for (const post of await listAutoPosts({ data: { site: "byggliggaren" } })) {
            entries.push({ path: `/blogg/${post.slug}`, changefreq: "monthly", priority: "0.7", lastmod: post.date });
          }
        } catch {
          /* ignore */
        }

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${BASE_URL}${e.path}</loc>`,
            e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            videoSitemapEntry("byggliggaren", e.path),
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
            Vary: "Host",
          },
        });
      },
    },
  },
});
