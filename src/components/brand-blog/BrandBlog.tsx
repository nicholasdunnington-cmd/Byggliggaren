import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PizzaHeader, PizzaFooter } from "@/components/pizza/PizzaLanding";
import { LoggenHeader, LoggenFooter } from "@/components/personalloggen/LoggenLanding";
import { formatDate, type BlogPost } from "@/lib/blog-posts";
import { restaurantShareMeta, RESTAURANT_SHARE_IMAGE } from "@/lib/restaurant-share";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { restaurantGuideParagraph } from "@/lib/restaurant-keyword-links";

export type BrandSite = "pizza" | "personalloggen";
type ListItem = { slug: string; title: string; date: string; excerpt: string };

const CFG: Record<BrandSite, { origin: string; name: string; theme: string; listTitle: string; listDesc: string; intro: string; cta: string }> = {
  pizza: {
    origin: "https://pizzaregistret.se",
    name: "Pizzaregistret",
    theme: "theme-pizza",
    listTitle: "Blogg om personalliggare för pizzeria | Pizzaregistret",
    listDesc: "Tips och guider om personalliggare för pizzerior: Skatteverkets krav, kontrollbesök, kontrollavgift och smidig incheckning för personalen.",
    intro: "Guider och tips om personalliggare, Skatteverkets krav och vardagen på pizzerian.",
    cta: "Testa Pizzaregistret – första månaden gratis",
  },
  personalloggen: {
    origin: "https://restaurangboken.se",
    name: "Restaurangboken",
    theme: "theme-loggen",
    listTitle: "Blogg om schema & stämpelklocka | Restaurangboken",
    listDesc: "Guider om schemaläggning, stämpelklocka, tidrapportering och personalliggare för restauranger, caféer och barer.",
    intro: "Guider om schemaläggning, stämpelklocka, tidrapportering och personalliggare för restaurang och café.",
    cta: "Testa Restaurangboken – första månaden gratis",
  },
};

function Shell({ site, children }: { site: BrandSite; children: React.ReactNode }) {
  const Header = site === "pizza" ? PizzaHeader : LoggenHeader;
  const Footer = site === "pizza" ? PizzaFooter : LoggenFooter;
  return (
    <div className={`${CFG[site].theme} min-h-screen bg-background text-foreground pb-10`}>
      <Header />
      <main className="mx-auto max-w-3xl w-full px-4 py-6">{children}</main>
      <Footer />
    </div>
  );
}

export function brandBlogListHead(site: BrandSite, posts: ListItem[]) {
  const c = CFG[site];
  const url = `${c.origin}/blogg`;
  return {
    meta: [
      { title: c.listTitle },
      { name: "description", content: c.listDesc },
      { property: "og:title", content: c.listTitle },
      { property: "og:description", content: c.listDesc },
      { property: "og:url", content: url },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: c.name },
      { name: "twitter:card", content: site === "personalloggen" ? "summary_large_image" : "summary" },
      ...(site === "personalloggen" ? restaurantShareMeta : []),
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Blog",
          name: `${c.name} blogg`,
          url,
          description: c.listDesc,
          blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, datePublished: p.date, url: `${c.origin}/blogg/${p.slug}` })),
        }),
      },
    ],
  };
}

export function brandBlogPostHead(site: BrandSite, post: BlogPost) {
  const c = CFG[site];
  const url = `${c.origin}/blogg/${post.slug}`;
  return {
    meta: [
      { title: post.title.length <= 42 ? `${post.title} | ${c.name}` : post.title },
      { name: "description", content: post.excerpt },
      { property: "og:title", content: post.title },
      { property: "og:description", content: post.excerpt },
      { property: "og:type", content: "article" },
      { property: "og:url", content: url },
      { property: "og:site_name", content: c.name },
      { name: "twitter:card", content: site === "personalloggen" ? "summary_large_image" : "summary" },
      ...(site === "personalloggen" ? restaurantShareMeta : []),
      { name: "twitter:title", content: post.title },
      { name: "twitter:description", content: post.excerpt },
      { property: "article:published_time", content: post.date },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: post.excerpt,
          datePublished: post.date,
          dateModified: post.date,
          author: { "@type": "Organization", name: c.name },
          publisher: { "@type": "Organization", name: c.name, url: c.origin },
          ...(site === "personalloggen" ? { image: RESTAURANT_SHARE_IMAGE } : {}),
          mainEntityOfPage: url,
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: c.name, item: `${c.origin}/` },
            { "@type": "ListItem", position: 2, name: "Blogg", item: `${c.origin}/blogg` },
            { "@type": "ListItem", position: 3, name: post.title, item: url },
          ],
        }),
      },
      ...(post.faq?.length
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: post.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
              }),
            },
          ]
        : []),
    ],
  };
}

function Cta({ site }: { site: BrandSite }) {
  return (
    <Link to="/login" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground hover:opacity-90">
      {CFG[site].cta} <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

// Endast interna sökvägar på samma sajt tillåts som länkar.
function renderInline(text: string) {
  const out: React.ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const href = m[2].startsWith("/") ? m[2] : null;
    out.push(href ? <a key={m.index} href={href} className="text-primary underline underline-offset-2">{m[1]}</a> : m[1]);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function BrandBlogList({ site, posts }: { site: BrandSite; posts: ListItem[] }) {
  return (
    <Shell site={site}>
      <h1 className="text-3xl md:text-4xl font-bold tracking-tight">Blogg</h1>
      <p className="mt-3 text-muted-foreground">{CFG[site].intro}</p>
      {posts.length === 0 ? (
        <p className="mt-10 text-muted-foreground">De första inläggen publiceras inom kort.</p>
      ) : (
        <ul className="mt-10 space-y-8">
          {posts.map((p) => (
            <li key={p.slug} className="border-b border-border pb-8 last:border-b-0">
              <time className="text-xs uppercase tracking-wide text-muted-foreground">{formatDate(p.date)}</time>
              <h2 className="mt-2 text-xl font-semibold tracking-tight">
                <Link to="/blogg/$slug" params={{ slug: p.slug }} className="hover:text-primary">{p.title}</Link>
              </h2>
              <p className="mt-3 text-muted-foreground">{p.excerpt}</p>
              <Link to="/blogg/$slug" params={{ slug: p.slug }} className="mt-3 inline-block text-sm font-medium text-primary hover:underline">
                Läs mer →
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-10"><Cta site={site} /></div>
    </Shell>
  );
}

export function BrandBlogPost({ site, post }: { site: BrandSite; post: BlogPost }) {
  return (
    <Shell site={site}>
      <Link to="/blogg" className="text-sm text-muted-foreground hover:text-primary">← Tillbaka till bloggen</Link>
      <article className="mt-6">
        <time className="text-xs uppercase tracking-wide text-muted-foreground">{formatDate(post.date)}</time>
        <h1 className="mt-2 text-3xl md:text-4xl font-bold tracking-tight">{post.title}</h1>
        <div className="mt-8 space-y-6 text-base leading-relaxed">
          {post.content.map((b, i) =>
            b.type === "h2" ? (
              <h2 key={i} className="pt-2 text-xl font-semibold tracking-tight">{b.text}</h2>
            ) : (
              <div key={i}><p>{renderInline(b.text)}</p>{site === "personalloggen" && b.sourceTopic ? <SkatteverketSource topic={b.sourceTopic} /> : null}</div>
            ),
          )}
          {site === "personalloggen" ? <p>{renderInline(restaurantGuideParagraph(post))}</p> : null}
        </div>
      </article>
      {site === "personalloggen" ? <p className="mt-8 border-t border-border pt-4 text-sm text-muted-foreground">Avsändare: Restaurangboken, Valverick AB. <Link to="/om-oss" className="text-primary underline">Om oss</Link> · <Link to="/kontakt" className="text-primary underline">Kontakt</Link>. Regeluppgifter är vägledning; kontrollera din verksamhets förutsättningar hos Skatteverket.</p> : null}
      <div className="mt-10"><Cta site={site} /></div>
      {post.faq?.length ? (
        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">Vanliga frågor</h2>
          <dl className="mt-6 space-y-6">
            {post.faq.map((f, i) => (
              <div key={i} className="border-b border-border pb-4">
                <dt className="font-semibold">{f.q}</dt>
                <dd className="mt-2 text-muted-foreground">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}
    </Shell>
  );
}

export function BrandBlogNotFound({ site }: { site: BrandSite }) {
  return (
    <Shell site={site}>
      <h1 className="text-3xl font-bold">Inlägget hittades inte</h1>
      <Link to="/blogg" className="mt-4 inline-block text-primary hover:underline">← Tillbaka till bloggen</Link>
    </Shell>
  );
}
