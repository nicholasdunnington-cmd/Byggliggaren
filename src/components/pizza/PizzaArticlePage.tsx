import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { PizzaHeader, PizzaFooter } from "@/components/pizza/PizzaLanding";
import { PIZZA_SITE, pizzaArticle, type PizzaArticle } from "@/lib/pizza-articles";

const OG = `${PIZZA_SITE}/pizza-og.jpg`;

function crumbs(a: PizzaArticle) {
  const list = [{ name: "Pizzaregistret", item: `${PIZZA_SITE}/` }];
  if (a.kind === "guide") list.push({ name: "Guider", item: `${PIZZA_SITE}/personalliggare-pizzeria` });
  if (a.kind === "jamforelse") list.push({ name: "Jämförelser", item: `${PIZZA_SITE}/personalliggare-pizzeria` });
  list.push({ name: a.h1, item: `${PIZZA_SITE}${a.path}` });
  return list;
}

export function pizzaArticleHead(path: string) {
  const a = pizzaArticle(path);
  if (!a) return { meta: [{ title: "Sidan hittades inte | Pizzaregistret" }, { name: "robots", content: "noindex" }] };
  const url = `${PIZZA_SITE}${a.path}`;
  return {
    meta: [
      { title: a.title },
      { name: "description", content: a.description },
      { property: "og:title", content: a.title },
      { property: "og:description", content: a.description },
      { property: "og:type", content: a.kind === "topic" ? "website" : "article" },
      { property: "og:url", content: url },
      { property: "og:site_name", content: "Pizzaregistret" },
      { property: "og:image", content: OG },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: a.title },
      { name: "twitter:description", content: a.description },
      { name: "twitter:image", content: OG },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify({
        "@context": "https://schema.org", "@type": "BreadcrumbList",
        itemListElement: crumbs(a).map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.item })),
      }) },
      { type: "application/ld+json", children: JSON.stringify({
        "@context": "https://schema.org", "@type": "FAQPage",
        mainEntity: a.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      }) },
    ],
  };
}

export function PizzaArticlePage({ path }: { path: string }) {
  const a = pizzaArticle(path)!;
  const related = a.related.map((p) => pizzaArticle(p)).filter(Boolean) as PizzaArticle[];
  return (
    <div className="theme-pizza min-h-screen bg-background text-foreground pb-10">
      <PizzaHeader />
      <main className="mx-auto w-full max-w-3xl px-4 py-4">
        <nav aria-label="Brödsmulor" className="text-sm text-muted-foreground">
          <Link to="/" className="underline">Pizzaregistret</Link>
          {a.kind !== "topic" && <> › <Link to="/personalliggare-pizzeria" className="underline">{a.kind === "guide" ? "Guider" : "Jämförelser"}</Link></>}
        </nav>
        <h1 className="mt-4 text-3xl md:text-4xl font-bold tracking-tight leading-tight">{a.h1}</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{a.intro}</p>

        <nav aria-label="Innehåll" className="mt-6 rounded-xl border border-border bg-card p-4">
          <p className="font-semibold">Innehåll</p>
          <ol className="mt-2 list-decimal pl-5 space-y-1 text-sm">
            {a.sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="text-primary underline">{s.heading}</a></li>)}
            {a.table && <li><a href="#jamforelse" className="text-primary underline">Jämförelse i tabell</a></li>}
            <li><a href="#vanliga-fragor" className="text-primary underline">Vanliga frågor</a></li>
          </ol>
        </nav>

        <article className="mt-8 space-y-8">
          {a.sections.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-20">
              <h2 className="text-xl md:text-2xl font-semibold">{s.heading}</h2>
              {s.paras.map((p) => <p key={p.slice(0, 40)} className="mt-3 leading-relaxed">{p}</p>)}
            </section>
          ))}
          {a.table && (
            <section id="jamforelse" className="scroll-mt-20 overflow-x-auto">
              <h2 className="text-xl md:text-2xl font-semibold">Jämförelse i tabell</h2>
              <table className="mt-3 w-full text-sm border border-border">
                <caption className="sr-only">{a.table.caption}</caption>
                <thead className="bg-card"><tr>{a.table.head.map((h) => <th key={h || "x"} className="p-2 text-left border-b border-border">{h}</th>)}</tr></thead>
                <tbody>{a.table.rows.map((r) => <tr key={r[0]}>{r.map((c, i) => i === 0 ? <th key={i} scope="row" className="p-2 text-left border-b border-border">{c}</th> : <td key={i} className="p-2 border-b border-border">{c}</td>)}</tr>)}</tbody>
              </table>
            </section>
          )}
        </article>

        <section className="mt-10 rounded-xl border border-border bg-card p-6">
          <h2 className="text-xl font-semibold">Kom igång med Pizzaregistret</h2>
          <p className="mt-2 text-muted-foreground">Första månaden gratis, sedan 299 kr/mån per verksamhet exkl. moms. Ingen bindningstid.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link to="/login" className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-6 py-3 font-semibold hover:opacity-90">Kom igång <ArrowRight className="h-5 w-5" /></Link>
          </div>
          <p className="mt-4 text-sm">
            {a.kind !== "topic" && <><Link to="/personalliggare-pizzeria" className="text-primary underline">Läs om elektronisk personalliggare för pizzeria</Link> · </>}
            <Link to="/pris" className="text-primary underline">Se pris och vad som ingår</Link>
          </p>
        </section>

        <section id="vanliga-fragor" className="mt-10 space-y-3 scroll-mt-20">
          <h2 className="text-xl md:text-2xl font-semibold">Vanliga frågor</h2>
          {a.faq.map((f) => (
            <details key={f.q} className="rounded-xl border border-border bg-card p-4">
              <summary className="cursor-pointer font-semibold">{f.q}</summary>
              <p className="mt-2 text-muted-foreground leading-relaxed">{f.a}</p>
            </details>
          ))}
        </section>

        <nav aria-label="Läs mer" className="mt-10">
          <h2 className="text-lg font-semibold">Läs mer</h2>
          <ul className="mt-2 space-y-2">
            {related.map((r) => <li key={r.path}><Link to={r.path} className="text-primary underline">{r.h1}</Link></li>)}
          </ul>
        </nav>

        <p className="mt-10 border-t border-border pt-4 text-sm text-muted-foreground">Informationen är en översikt och ersätter inte juridisk rådgivning.</p>
      </main>
      <PizzaFooter />
    </div>
  );
}

export function PizzaReadMore() {
  const groups = [
    { label: "Guider", items: ["/personalliggare-pizzeria", "/guider/personalliggare-pizzeria", "/guider/kontrollavgift-personalliggare", "/guider/vem-ska-registreras", "/guider/personalliggare-utan-id06", "/guider/personalliggare-och-lon", "/guider/oanmald-kontroll"] },
    { label: "Jämförelser", items: ["/jamforelse/personalliggare-pizzeria", "/jamforelse/alternativ-till-id06"] },
  ];
  return (
    <section aria-labelledby="las-mer" className="space-y-3">
      <h2 id="las-mer" className="text-xl md:text-2xl font-semibold">Läs mer</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        {groups.map((g) => (
          <div key={g.label}>
            <h3 className="font-semibold">{g.label}</h3>
            <ul className="mt-2 space-y-1.5">
              {g.items.map((p) => { const a = pizzaArticle(p)!; return <li key={p}><Link to={p} className="text-primary underline">{a.h1}</Link></li>; })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
