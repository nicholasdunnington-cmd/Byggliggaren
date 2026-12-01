import { Link } from "@tanstack/react-router";
import { HardHat, ShieldCheck } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CtaPill } from "@/components/CtaPill";
import { SkatteverketLink } from "@/components/SkatteverketSource";

export type TradeFaq = { q: string; a: string };

export type TradeSection = { heading: string; paragraphs: string[]; bullets?: string[] };

export type TradePageData = {
  slug: string; // t.ex. "personalliggare-snickare"
  crumb: string; // "Snickare"
  badge: string;
  h1: string;
  lead: string;
  title: string; // ≤60 tecken
  description: string; // ≤160 tecken
  ogTitle: string;
  sections: TradeSection[];
  faqHeading: string;
  faq: TradeFaq[];
  closingHeading: string;
  closingText: string;
};

export const TRADE_LINKS = [
  { to: "/personalliggare-snickare", label: "Snickare" },
  { to: "/personalliggare-malare", label: "Målare" },
  { to: "/personalliggare-plattsattare", label: "Plattsättare" },
  { to: "/personalliggare-taklaggare", label: "Takläggare" },
  { to: "/personalliggare-fasad", label: "Fasad" },
  { to: "/personalliggare-rivning", label: "Rivning" },
  { to: "/personalliggare-markarbeten", label: "Markarbeten" },
  { to: "/personalliggare-elektriker", label: "Elektriker" },
  { to: "/personalliggare-vvs", label: "VVS" },
];

export function tradeHead(d: TradePageData) {
  const url = `https://byggliggaren.com/${d.slug}`;
  return {
    meta: [
      { title: d.title },
      { name: "description", content: d.description },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: d.ogTitle },
      { property: "og:description", content: d.description },
      { property: "og:url", content: url },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Hem", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Personalliggare bygg", item: "https://byggliggaren.com/personalliggare-bygg" },
            { "@type": "ListItem", position: 3, name: d.crumb, item: url },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: d.faq.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  };
}

export function TradePage({ d }: { d: TradePageData }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <Breadcrumbs
            items={[
              { label: "Hem", to: "/" },
              { label: "Personalliggare bygg", to: "/personalliggare-bygg" },
              { label: d.crumb },
            ]}
          />
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <HardHat className="h-3.5 w-3.5" />
            {d.badge}
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">{d.h1}</h1>
          <p className="mt-4 text-lg text-muted-foreground">{d.lead}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <CtaPill to="/login">Skapa projekt – 299 kr/mån exkl. moms</CtaPill>
            <Link to="/personalliggare-bygg" className="text-sm font-medium text-primary hover:underline">
              Allt om personalliggare bygg →
            </Link>
          </div>
          <div className="mt-4">
          </div>

          {d.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-2xl font-semibold mt-10">{s.heading}</h2>
              {s.paragraphs.map((p) => (
                <p key={p.slice(0, 32)} className="mt-3 text-muted-foreground">{p}</p>
              ))}
              {s.bullets && (
                <ul className="mt-3 space-y-2">
                  {s.bullets.map((b) => (
                    <li key={b} className="flex items-start gap-2 text-base">
                      <MarketingCheck />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <p className="mt-6 text-muted-foreground">
            Byggliggaren är en{" "}
            <Link to="/personalliggare-bygg" className="text-primary underline underline-offset-2 hover:opacity-80">personalliggare för byggarbetsplatser</Link>{" "}
            där alla checkar in med en{" "}
            <Link to="/digital-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">digital personalliggare med QR-kod</Link>.
            Osäker på om ditt jobb omfattas? Läs om{" "}
            <Link to="/krav" className="text-primary underline underline-offset-2 hover:opacity-80">Skatteverkets krav</Link>, gör{" "}
            <Link to="/behover-jag-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">testet på en minut</Link>{" "}
            eller se{" "}
            <Link to="/pris" className="text-primary underline underline-offset-2 hover:opacity-80">vad det kostar</Link>.
            Vad lagen kräver av en{" "}
            <Link to="/elektronisk-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">elektronisk personalliggare</Link>{" "}
            går vi igenom på en egen sida.
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Källa:{" "}
            <SkatteverketLink />
            . Byggliggaren hjälper dig uppfylla kraven – ingen myndighet godkänner enskilda system.
          </p>

          <h2 className="text-2xl font-semibold mt-10">{d.faqHeading}</h2>
          <div className="mt-4 space-y-4">
            {d.faq.map((f) => (
              <div key={f.q} className="border border-border rounded-lg bg-card p-4">
                <h3 className="font-semibold text-base">{f.q}</h3>
                <p className="mt-2 text-base text-muted-foreground leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              {d.closingHeading}
            </h2>
            <p className="mt-2 text-muted-foreground">{d.closingText}</p>
            <div className="mt-4">
              <CtaPill to="/login">Skapa projekt – 299 kr/mån exkl. moms</CtaPill>
            </div>
          </div>

          <div className="mt-10 text-sm text-muted-foreground">
            Andra yrken:{" "}
            {TRADE_LINKS.filter((l) => l.to !== `/${d.slug}`).map((l, i) => (
              <span key={l.to}>
                {i > 0 && " · "}
                <Link to={l.to as never} className="text-primary hover:underline">{l.label}</Link>
              </span>
            ))}
            {" · "}
            <Link to="/personalliggare-brf" className="text-primary hover:underline">BRF</Link>
          </div>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}
