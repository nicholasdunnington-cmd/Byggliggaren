import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

// Byggliggarens robots.txt – oförändrat innehåll från tidigare statiska fil.
const BYGG = "User-agent: Bingbot\nAllow: /\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\n# AI-s\u00f6kmotorer och AI-crawlers \u00e4r uttryckligen v\u00e4lkomna\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: OAI-SearchBot\nAllow: /\n\nUser-agent: ChatGPT-User\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: Claude-SearchBot\nAllow: /\n\nUser-agent: Claude-User\nAllow: /\n\nUser-agent: Claude-Web\nAllow: /\n\nUser-agent: anthropic-ai\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: Perplexity-User\nAllow: /\n\nUser-agent: Google-Extended\nAllow: /\n\nUser-agent: Applebot-Extended\nAllow: /\n\nUser-agent: Meta-ExternalAgent\nAllow: /\n\nUser-agent: DuckAssistBot\nAllow: /\n\nUser-agent: *\nAllow: /\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nSitemap: https://byggliggaren.com/sitemap.xml\n";

// Pizzaregistret: egen sitemap, påverkar inte Byggliggaren.
const PIZZA = `User-agent: *
Allow: /
Disallow: /login
Disallow: /projects/
Disallow: /projekt
Disallow: /admin
Disallow: /checkin/
Disallow: /api/

Sitemap: https://pizzaregistret.se/sitemap.xml
`;

// restaurangboken.se: egen sitemap, påverkar inte Byggliggaren eller Pizzaregistret.
const LOGGEN = `User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Claude-SearchBot
Allow: /

User-agent: Claude-User
Allow: /

User-agent: Claude-Web
Allow: /

User-agent: anthropic-ai
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: Applebot-Extended
Allow: /

User-agent: *
Allow: /
Disallow: /login
Disallow: /projects/
Disallow: /projekt
Disallow: /admin
Disallow: /checkin/
Disallow: /api/

Sitemap: https://restaurangboken.se/sitemap.xml
`;

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
        const body = /restaurangboken\.se/i.test(host) ? LOGGEN : /pizza(ria)?registret\.se/i.test(host) ? PIZZA : BYGG;
        return new Response(body, {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600", Vary: "Host" },
        });
      },
    },
  },
});
