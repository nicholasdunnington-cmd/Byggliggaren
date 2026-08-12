import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { BLOG_POSTS } from "@/lib/blog-posts";

const BASE_URL = "https://byggliggaren.com";

interface SitemapEntry {
  path: string;
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const today = new Date().toISOString().split("T")[0];

        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0", lastmod: today },
          { path: "/behover-jag-personalliggare", changefreq: "weekly", priority: "0.9", lastmod: today },
          { path: "/blogg", changefreq: "weekly", priority: "0.8", lastmod: today },
          { path: "/digital-personalliggare", changefreq: "monthly", priority: "0.9", lastmod: today },
          { path: "/fortnox", changefreq: "monthly", priority: "0.8", lastmod: today },
          { path: "/funktion", changefreq: "monthly", priority: "0.8", lastmod: today },
          { path: "/krav", changefreq: "monthly", priority: "0.8", lastmod: today },
          { path: "/personalliggare", changefreq: "monthly", priority: "0.8", lastmod: today },
          { path: "/personalliggare-bygg", changefreq: "monthly", priority: "0.8", lastmod: today },
          { path: "/personalliggare-app", changefreq: "monthly", priority: "0.9", lastmod: today },
          { path: "/personalliggare-rot-id06", changefreq: "monthly", priority: "0.9", lastmod: today },
          { path: "/personalliggare-mark-anlaggning", changefreq: "monthly", priority: "0.9", lastmod: today },
          { path: "/jamfor", changefreq: "monthly", priority: "0.9", lastmod: today },
          { path: "/projekt", changefreq: "monthly", priority: "0.7", lastmod: today },
          { path: "/om-oss", changefreq: "monthly", priority: "0.6", lastmod: today },
          { path: "/gdpr", changefreq: "monthly", priority: "0.5", lastmod: today },
          { path: "/kvitton", changefreq: "monthly", priority: "0.5", lastmod: today },
          { path: "/terms", changefreq: "monthly", priority: "0.5", lastmod: today },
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

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${BASE_URL}${e.path}</loc>`,
            e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
