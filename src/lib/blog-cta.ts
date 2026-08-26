import type { LinkProps } from "@tanstack/react-router";
import { BLOG_POSTS, type BlogPost } from "@/lib/blog-posts";

export type BlogIntent = "regler" | "kom-igang";

export type BlogCtaConfig = {
  intent: BlogIntent;
  /** Rubrik i CTA-blocket. */
  heading: string;
  /** Kort säljande text. */
  body: string;
  /** Primär åtgärd. */
  primary: { to: LinkProps["to"]; label: string };
  /** Sekundär åtgärd. */
  secondary: { to: LinkProps["to"]; label: string };
};

const REGLER_HINTS = [
  "krav",
  "skatteverket",
  "lag",
  "regler",
  "ansvar",
  "behover",
  "kontroll",
  "id06",
  "vad-ar",
  "vad-galler",
  "misstag",
  "konsekvenser",
  "privatpersoner",
  "branscher",
];

/** Läsarens avsikt styr vart CTA:n pekar. */
export function getPostIntent(post: BlogPost): BlogIntent {
  const haystack = `${post.slug} ${post.title} ${(post.keywords ?? []).join(" ")}`.toLowerCase();
  const reglerScore = REGLER_HINTS.filter((h) => haystack.includes(h)).length;
  // "app", "qr", "kom igång", "jämförelse" väger mot kommersiell avsikt
  const commercial = ["app", "qr", "kom igang", "kommer igang", "registrerar", "smidig", "jamfor", "jämför", "basta", "webblosning", "vaxer"].filter(
    (h) => haystack.includes(h)
  ).length;
  return commercial >= reglerScore ? "kom-igang" : "regler";
}

export function getCtaConfig(post: BlogPost): BlogCtaConfig {
  const intent = getPostIntent(post);
  if (intent === "regler") {
    return {
      intent,
      heading: "Klara kraven utan krångel",
      body:
        "Byggliggaren är en digital personalliggare som möter Skatteverkets krav – QR-incheckning, automatisk arkivering i två år och inget ID06 behövs.",
      primary: { to: "/behover-jag-personalliggare", label: "Testa om jag behöver en personalliggare" },
      secondary: { to: "/krav", label: "Läs Skatteverkets krav" },
    };
  }
  return {
    intent,
    heading: "Kom igång på 10 minuter",
    body:
      "Skapa projektet, skriv ut QR-koden och låt personalen checka in via mobilen. Webb och app ingår – ingen bindningstid.",
    primary: { to: "/login", label: "Skapa projekt" },
    secondary: { to: "/funktion", label: "Se hur det fungerar" },
  };
}

/** Relaterade inlägg baserat på gemensamma nyckelord och sökordslikhet. */
export function getRelatedPosts(post: BlogPost, limit = 3): BlogPost[] {
  const own = new Set((post.keywords ?? []).map((k) => k.toLowerCase()));
  const ownTokens = new Set(post.slug.split("-").filter((t) => t.length > 3));

  const scored = BLOG_POSTS.filter((p) => p.slug !== post.slug).map((p) => {
    let score = 0;
    for (const k of p.keywords ?? []) if (own.has(k.toLowerCase())) score += 2;
    for (const t of p.slug.split("-")) if (ownTokens.has(t)) score += 1;
    return { post: p, score };
  });

  return scored
    .sort((a, b) => b.score - a.score || (a.post.date < b.post.date ? 1 : -1))
    .slice(0, limit)
    .map((s) => s.post);
}
