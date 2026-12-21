import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { isEntreprenadkollHost } from "@/lib/entreprenadkoll-host";
import { EK_ROBOTS } from "@/lib/entreprenadkoll-seo";

// Byggliggarens robots.txt – oförändrat innehåll från tidigare statiska fil.
const BYGG = "User-agent: Bingbot\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\n# AI-s\u00f6kmotorer och AI-crawlers \u00e4r uttryckligen v\u00e4lkomna\nUser-agent: GPTBot\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nUser-agent: OAI-SearchBot\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nUser-agent: ChatGPT-User\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nUser-agent: ClaudeBot\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nUser-agent: Claude-SearchBot\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nUser-agent: Claude-User\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nUser-agent: Claude-Web\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nUser-agent: anthropic-ai\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nUser-agent: PerplexityBot\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nUser-agent: Perplexity-User\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nUser-agent: Google-Extended\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nUser-agent: Applebot-Extended\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nUser-agent: Meta-ExternalAgent\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nUser-agent: DuckAssistBot\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nUser-agent: *\nAllow: /\nAllow: /api/public/facts.json\nDisallow: /login\nDisallow: /projects/\nDisallow: /projekt\nDisallow: /admin\nDisallow: /checkin/\nDisallow: /api/\nDisallow: /skv/\nDisallow: /unsubscribe\nDisallow: /email/\nDisallow: /lovable/\nDisallow: /kvitton\n\nSitemap: https://byggliggaren.com/sitemap.xml\n";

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
Allow: /api/public/facts.json
Disallow: /login
Disallow: /projects/
Disallow: /projekt
Disallow: /admin
Disallow: /checkin/
Disallow: /api/

User-agent: OAI-SearchBot
Allow: /
Allow: /api/public/facts.json
Disallow: /login
Disallow: /projects/
Disallow: /projekt
Disallow: /admin
Disallow: /checkin/
Disallow: /api/

User-agent: ChatGPT-User
Allow: /
Allow: /api/public/facts.json
Disallow: /login
Disallow: /projects/
Disallow: /projekt
Disallow: /admin
Disallow: /checkin/
Disallow: /api/

User-agent: ClaudeBot
Allow: /
Allow: /api/public/facts.json
Disallow: /login
Disallow: /projects/
Disallow: /projekt
Disallow: /admin
Disallow: /checkin/
Disallow: /api/

User-agent: Claude-SearchBot
Allow: /
Allow: /api/public/facts.json
Disallow: /login
Disallow: /projects/
Disallow: /projekt
Disallow: /admin
Disallow: /checkin/
Disallow: /api/

User-agent: Claude-User
Allow: /
Allow: /api/public/facts.json
Disallow: /login
Disallow: /projects/
Disallow: /projekt
Disallow: /admin
Disallow: /checkin/
Disallow: /api/

User-agent: Claude-Web
Allow: /
Allow: /api/public/facts.json
Disallow: /login
Disallow: /projects/
Disallow: /projekt
Disallow: /admin
Disallow: /checkin/
Disallow: /api/

User-agent: anthropic-ai
Allow: /
Allow: /api/public/facts.json
Disallow: /login
Disallow: /projects/
Disallow: /projekt
Disallow: /admin
Disallow: /checkin/
Disallow: /api/

User-agent: PerplexityBot
Allow: /
Allow: /api/public/facts.json
Disallow: /login
Disallow: /projects/
Disallow: /projekt
Disallow: /admin
Disallow: /checkin/
Disallow: /api/

User-agent: Google-Extended
Allow: /
Allow: /api/public/facts.json
Disallow: /login
Disallow: /projects/
Disallow: /projekt
Disallow: /admin
Disallow: /checkin/
Disallow: /api/

User-agent: Applebot-Extended
Allow: /
Allow: /api/public/facts.json
Disallow: /login
Disallow: /projects/
Disallow: /projekt
Disallow: /admin
Disallow: /checkin/
Disallow: /api/

User-agent: *
Allow: /
Allow: /api/public/facts.json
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
        const body = isEntreprenadkollHost(host) ? EK_ROBOTS : /restaurangboken\.se/i.test(host) ? LOGGEN : /pizza(ria)?registret\.se/i.test(host) ? PIZZA : BYGG;
        return new Response(body, {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600", Vary: "Host" },
        });
      },
    },
  },
});
