import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { EkMarketingHeader } from "@/components/hantverkaravtalet/HantverkaravtaletLanding";
import { EkWebFooter } from "./EkShell";
import { EK_BLOG_POSTS, EK_BLOG_SOURCES, ekBlogDate, type EkBlogPost } from "@/lib/entreprenadkoll-blog";

function BlogFrame({ children }: { children: ReactNode }) {
  return <div className="ha-theme min-h-screen flex flex-col bg-background text-foreground">
    <EkMarketingHeader />
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:py-14">{children}</main>
    <EkWebFooter />
  </div>;
}

export function EkBlogList() {
  return <BlogFrame>
    <p className="ha-eyebrow">ENTREPRENADKOLLS BLOGG</p>
    <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight">Avtal, tillägg och fakturaunderlag</h1>
    <p className="mt-4 text-muted-foreground leading-relaxed">Praktiska guider för den lilla hantverksfirman. Sakliga råd med källor från Konsumentverket och Skatteverket.</p>
    <div className="mt-10 space-y-8">{EK_BLOG_POSTS.map(post => <article key={post.slug} className="border-b border-border pb-8">
      <time className="text-xs text-muted-foreground" dateTime={post.date}>{ekBlogDate(post.date)}</time>
      <h2 className="mt-2 text-xl font-semibold"><Link to="/blogg/$slug" params={{ slug: post.slug }} search={{ site: "entreprenadkoll" }} className="hover:underline underline-offset-4">{post.title}</Link></h2>
      <p className="mt-3 text-muted-foreground leading-relaxed">{post.excerpt}</p>
      <Link to="/blogg/$slug" params={{ slug: post.slug }} search={{ site: "entreprenadkoll" }} className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">Läs artikeln →</Link>
    </article>)}</div>
  </BlogFrame>;
}

export function EkBlogArticle({ post }: { post: EkBlogPost }) {
  return <BlogFrame>
    <Link to="/blogg" search={{ site: "entreprenadkoll" }} className="inline-flex min-h-11 items-center text-sm text-muted-foreground underline underline-offset-4">← Tillbaka till bloggen</Link>
    <article className="mt-5">
      <time className="text-xs text-muted-foreground" dateTime={post.date}>{ekBlogDate(post.date)} · Entreprenadkoll</time>
      <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight">{post.title}</h1>
      <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{post.excerpt}</p>
      <div className="mt-9 space-y-9">{post.sections.map(section => <section key={section.title}>
        <h2 className="text-xl font-semibold">{section.title}</h2>
        <p className="mt-3 leading-relaxed">{section.text}</p>
        {"source" in section && <p className="mt-3 text-sm text-muted-foreground">Källa: <a href={EK_BLOG_SOURCES[section.source].url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{EK_BLOG_SOURCES[section.source].label} ↗</a></p>}
      </section>)}</div>
      <p className="mt-9 border-t border-border pt-5 text-sm leading-relaxed text-muted-foreground">Allmän information, inte individuell juridisk eller skatterättslig rådgivning. Hantverkaren ansvarar för arbetet gentemot kunden. Kontrollera aktuella villkor och regler för ditt uppdrag.</p>
    </article>
    <aside className="mt-9 rounded-xl border border-border p-5" aria-label="Fler guider">
      <h2 className="font-semibold">Läs också</h2>
      <ul className="mt-3 space-y-3">{EK_BLOG_POSTS.filter(other => other.slug !== post.slug).map(other => <li key={other.slug}><Link to="/blogg/$slug" params={{ slug: other.slug }} search={{ site: "entreprenadkoll" }} className="underline underline-offset-4">{other.title}</Link></li>)}</ul>
      <Link to="/" className="mt-5 inline-flex min-h-11 items-center text-sm font-semibold">Till Entreprenadkoll →</Link>
    </aside>
  </BlogFrame>;
}

export function EkBlogNotFound() {
  return <BlogFrame><h1 className="text-3xl font-semibold">Inlägget hittades inte</h1><p className="mt-4 text-muted-foreground">Den här artikeln finns inte i Entreprenadkolls blogg.</p><Link to="/blogg" search={{ site: "entreprenadkoll" }} className="mt-5 inline-flex min-h-11 items-center underline">Tillbaka till bloggen</Link></BlogFrame>;
}