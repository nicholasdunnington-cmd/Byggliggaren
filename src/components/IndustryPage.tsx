import { Link } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CtaPill } from "@/components/CtaPill";
import { SkatteverketLink } from "@/components/SkatteverketSource";
import { industrySkatteverketTopic } from "@/lib/skatteverket-links";


export type Faq = { q: string; a: string };

export type IndustryPageProps = {
  /** Bransch i gemener, används i H1 och löptext, t.ex. "restaurang" */
  industry: string;
  /** Kort etikett i brödsmulor och badge */
  crumbLabel: string;
  badge: string;
  image: { src: string; alt: string };
  /** Underrubrik direkt under H1 */
  intro: string;
  pain: { heading: string; paragraphs: string[] };
  rules: { heading: string; paragraphs: string[]; bullets: string[] };
  how: { heading: string; items: { title: string; text: string }[] };
  faqHeading: string;
  faq: Faq[];
  closing: { heading: string; text: string };
  related: { to: string; label: string }[];
  /** Extra brödsmula mellan hubben och den här sidan, t.ex. Fordonsservice */
  parentCrumb?: { label: string; to: string };
  /** Egen H1 om standardformuleringen inte passar */
  h1?: string;
  /** Egen text under H1 (ersätter standardstycket om byggbranschen) */
  lead?: string;
};

export function IndustryPage(props: IndustryPageProps) {
  const { industry, crumbLabel, badge, image, intro, pain, rules, how, faqHeading, faq, closing, related, parentCrumb, h1, lead } = props;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <Breadcrumbs
            items={[
              { label: "Hem", to: "/" },
              { label: "Personalliggare för fler branscher", to: "/personalliggare-for" },
              ...(parentCrumb ? [{ label: parentCrumb.label, to: parentCrumb.to }] : []),
              { label: crumbLabel },
            ]}
          />


          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <ShieldCheck className="h-3.5 w-3.5" />
            {badge}
          </div>

          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            {h1 ?? `Personalliggare för ${industry} — enkelt och lagenligt`}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            {lead ??
              `Byggliggaren startade i byggbranschen och är byggt för dess krav på personalliggare — samma beprövade system fungerar lika bra för ${industry}.`}
          </p>
          <p className="mt-3 text-base text-muted-foreground">{intro}</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <CtaPill to="/login">Kom igång – 299 kr/mån exkl. moms</CtaPill>
            <Link to="/personalliggare-for" className="text-sm font-medium text-primary hover:underline">
              Se alla branscher vi stödjer →
            </Link>
          </div>

          {/* TODO: ersätt med riktigt kundfoto för {crumbLabel} */}
          <div className="relative mt-8">
            <img
              src={image.src}
              alt={image.alt}
              width={1200}
              height={800}
              loading="lazy"
              className="w-full rounded-lg border border-border object-cover"
            />
            <div className="absolute bottom-2 right-2 max-w-[calc(100%-1rem)] rounded-md bg-background/90 backdrop-blur px-2.5 py-1.5 border border-border shadow-sm">
            </div>
          </div>


          <h2 className="text-2xl font-semibold mt-12">{pain.heading}</h2>
          {pain.paragraphs.map((p) => (
            <p key={p.slice(0, 24)} className="mt-3 text-muted-foreground">
              {p}
            </p>
          ))}

          <h2 className="text-2xl font-semibold mt-10">{rules.heading}</h2>
          {rules.paragraphs.map((p) => (
            <p key={p.slice(0, 24)} className="mt-3 text-muted-foreground">
              {p}
            </p>
          ))}
          <ul className="mt-3 space-y-2">
            {rules.bullets.map((b) => (
              <li key={b} className="flex items-start gap-2 text-base">
                <MarketingCheck />
                <span>{b}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            Källa:{" "}
            <SkatteverketLink topic={industrySkatteverketTopic(industry)} />
            . Byggliggaren är ett verktyg som hjälper dig uppfylla kraven – ingen myndighet godkänner enskilda system.
          </p>

          <h2 className="text-2xl font-semibold mt-10">{how.heading}</h2>
          <div className="mt-4 grid sm:grid-cols-2 gap-4">
            {how.items.map((i) => (
              <div key={i.title} className="border border-border rounded-lg bg-card p-4">
                <div className="font-semibold text-foreground text-sm">{i.title}</div>
                <p className="mt-2 text-base text-muted-foreground leading-snug">{i.text}</p>
              </div>
            ))}
          </div>

          <p className="mt-4 text-muted-foreground">
            Läs mer om hur en{" "}
            <Link to="/digital-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">digital personalliggare med QR-kod</Link>{" "}
            fungerar, eller använd vår{" "}
            <Link to="/personalliggare-app" className="text-primary underline underline-offset-2 hover:opacity-80">personalliggare som app</Link>{" "}
            i mobilen.
          </p>

          <h2 className="text-2xl font-semibold mt-10">{faqHeading}</h2>
          <div className="mt-4 space-y-4">
            {faq.map((f) => (
              <div key={f.q} className="border border-border rounded-lg bg-card p-4">
                <h3 className="font-semibold text-base">{f.q}</h3>
                <p className="mt-2 text-base text-muted-foreground leading-relaxed">{f.a}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              {closing.heading}
            </h2>
            <p className="mt-2 text-muted-foreground">{closing.text}</p>
            <div className="mt-4">
              <CtaPill to="/login">Kom igång – 299 kr/mån exkl. moms</CtaPill>
            </div>
          </div>

          <div className="mt-10 text-sm text-muted-foreground">
            Läs vidare:{" "}
            {related.map((r, i) => (
              <span key={r.to}>
                {i > 0 && " · "}
                <Link to={r.to as never} className="text-primary hover:underline">
                  {r.label}
                </Link>
              </span>
            ))}
          </div>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}

export function industryHead(opts: {
  slug: string;
  title: string;
  description: string;
  ogTitle: string;
  crumbLabel: string;
  faq: Faq[];
  /** Mellanliggande brödsmula, t.ex. { label: "Fordonsservice", slug: "fordonsservice" } */
  parentCrumb?: { label: string; slug: string };
}) {
  const url = `https://byggliggaren.com/personalliggare-for/${opts.slug}`;
  const parentItems = opts.parentCrumb
    ? [
        {
          "@type": "ListItem",
          position: 3,
          name: opts.parentCrumb.label,
          item: `https://byggliggaren.com/personalliggare-for/${opts.parentCrumb.slug}`,
        },
      ]
    : [];
  return {
    meta: [
      { title: opts.title },
      { name: "description", content: opts.description },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: opts.ogTitle },
      { property: "og:description", content: opts.description },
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
            {
              "@type": "ListItem",
              position: 2,
              name: "Personalliggare för fler branscher",
              item: "https://byggliggaren.com/personalliggare-for",
            },
            ...parentItems,
            { "@type": "ListItem", position: 3 + parentItems.length, name: opts.crumbLabel, item: url },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: opts.faq.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }),
      },
    ],
  };
}
