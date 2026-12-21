import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { BlogCtaTop, BlogCtaMid, BlogCtaBottom } from "@/components/blog/BlogCta";
import { BlogStickyCta } from "@/components/blog/BlogStickyCta";
import {
  BlogPriceCompare,
  BlogTrustRow,
  BlogShowcase,
  BlogFaqCta,
} from "@/components/blog/BlogConversion";
import { RelatedPosts } from "@/components/blog/RelatedPosts";
import { getCtaConfig, getRelatedPosts } from "@/lib/blog-cta";
import { getPost, formatDate, type BlogPost } from "@/lib/blog-posts";
import { getAutoPost } from "@/lib/auto-blog.functions";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { getSiteBrand } from "@/lib/site-brand";
import { BrandBlogPost, BrandBlogNotFound, brandBlogPostHead } from "@/components/brand-blog/BrandBlog";
import { RESTAURANT_GUIDES } from "@/lib/restaurant-guides";
import { blogKeywordParagraph, removedPostTarget } from "@/lib/blog-keyword-links";
import { getIsEntreprenadkollLegalSite } from "@/lib/entreprenadkoll-site";
import { getEkBlogPost, ekBlogHead } from "@/lib/entreprenadkoll-blog";
import { EkBlogArticle, EkBlogNotFound } from "@/components/entreprenadkoll/EkBlog";

// Parse inline markdown-style links [label](href) inside paragraph text.
function renderInlineLinks(text: string) {
  const parts: Array<string | { label: string; href: string }> = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    parts.push({ label: m[1], href: m[2] });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.map((p, i) =>
    typeof p === "string" ? (
      <span key={i}>{p}</span>
    ) : (
      <a key={i} href={p.href} className="text-primary underline underline-offset-2 hover:opacity-80">
        {p.label}
      </a>
    )
  );
}

export const Route = createFileRoute("/blogg_/$slug")({
  validateSearch: (search: Record<string, unknown>): { site?: string } => typeof search["site"] === "string" ? { site: search["site"] } : {},
  loaderDeps: ({ search }) => ({ site: search.site }),
  loader: async ({ params, deps }) => {
    const brand = getSiteBrand();
    if (getIsEntreprenadkollLegalSite(deps.site)) {
      const ekPost = getEkBlogPost(params.slug);
      if (!ekPost) throw notFound();
      return { post: undefined, ekPost, brand };
    }
    if (brand !== "byggliggaren") {
      const guide = brand === "personalloggen" ? RESTAURANT_GUIDES.find((post) => post.slug === params.slug) : undefined;
      const post = guide ?? await getAutoPost({ data: { slug: params.slug, site: brand } });
      if (!post) throw notFound();
      if (guide && typeof window === "undefined") {
        import("@/lib/indexnow-auto.server").then((m) => m.maybePingFreshPosts("personalloggen")).catch(() => {});
      }
      return { post, brand, ekPost: undefined };
    }
    const post = getPost(params.slug) ?? (await getAutoPost({ data: { slug: params.slug, site: "byggliggaren" } }));
    // Missing or removed Byggliggaren posts redirect to the page covering the same topic.
    if (!post) throw redirect({ to: removedPostTarget(params.slug) as "/", statusCode: 301 });
    // Auto-ping IndexNow for newly published posts (server-side only,
    // fire-and-forget, deduped per server instance).
    if (typeof window === "undefined") {
      import("@/lib/indexnow-auto.server")
        .then((m) => m.maybePingFreshPosts())
        .catch(() => {});
    }
    return { post, brand, ekPost: undefined };
  },
  head: ({ loaderData }) => {
    if (loaderData?.ekPost) return ekBlogHead(loaderData.ekPost);
    const post = loaderData?.post;
    if (!post) return { meta: [{ title: "Inlägget hittades inte" }, { name: "robots", content: "noindex, nofollow" }] };
    if (loaderData.brand !== "byggliggaren") return brandBlogPostHead(loaderData.brand, post);
    const url = `https://byggliggaren.com/blogg/${post.slug}`;
    const ogImage = post.ogImage
      ? post.ogImage.startsWith("http")
        ? post.ogImage
        : `https://byggliggaren.com${post.ogImage}`
      : undefined;
    return {
      meta: [
        { title: post.title.length <= 45 ? `${post.title} | Byggliggaren` : post.title },
        { name: "description", content: post.excerpt },
        { property: "og:title", content: post.title },
        { property: "og:description", content: post.excerpt },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { property: "og:site_name", content: "Byggliggaren" },
        ...(ogImage
          ? [
              { property: "og:image", content: ogImage },
              { property: "og:image:width", content: "1200" },
              { property: "og:image:height", content: "630" },
              { property: "og:image:alt", content: post.title },
            ]
          : []),
        { name: "twitter:card", content: ogImage ? "summary_large_image" : "summary" },
        { name: "twitter:title", content: post.title },
        { name: "twitter:description", content: post.excerpt },
        ...(ogImage ? [{ name: "twitter:image", content: ogImage }] : []),
        { property: "article:published_time", content: post.date },
        ...(post.updatedAt
          ? [{ property: "article:modified_time", content: post.updatedAt }]
          : []),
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
            dateModified: post.updatedAt ?? post.date,
            ...(ogImage ? { image: [ogImage] } : {}),
            author: { "@type": "Organization", name: "Byggliggaren" },
            publisher: { "@type": "Organization", name: "Byggliggaren", url: "https://byggliggaren.com" },
            mainEntityOfPage: url,
          }),
        },
        ...(post.faq?.length
          ? [
              {
                type: "application/ld+json",
                children: JSON.stringify({
                  "@context": "https://schema.org",
                  "@type": "FAQPage",
                  mainEntity: post.faq.map((f) => ({
                    "@type": "Question",
                    name: f.q,
                    acceptedAnswer: { "@type": "Answer", text: f.a },
                  })),
                }),
              },
            ]
          : []),
      ],
    };
  },


  component: BlogPostPage,
  notFoundComponent: () => {
    const { site } = Route.useSearch();
    if (getIsEntreprenadkollLegalSite(site)) return <EkBlogNotFound />;
    const brand = getSiteBrand();
    if (brand !== "byggliggaren") return <BrandBlogNotFound site={brand} />;
    return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 py-12">
        <h1 className="text-2xl md:text-4xl font-semibold">Inlägget hittades inte</h1>
        <Link to="/blogg" className="mt-4 inline-block text-primary hover:underline">
          ← Tillbaka till bloggen
        </Link>
      </main>
    </div>
  );
  },
  errorComponent: ({ error }) => (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 py-12">
        <h1 className="text-2xl md:text-4xl font-semibold">Något gick fel</h1>
        <p className="mt-2 text-muted-foreground">{(error as Error).message}</p>
      </main>
    </div>
  ),
});

function BlogPostPage() {
  const { post, brand, ekPost } = Route.useLoaderData();
  if (ekPost) return <EkBlogArticle post={ekPost} />;
  if (!post) return <EkBlogNotFound />;
  if (brand !== "byggliggaren") return <BrandBlogPost site={brand} post={post} />;
  return <ByggBlogPost post={post} />;
}

function ByggBlogPost({ post }: { post: BlogPost }) {
  const cta = getCtaConfig(post);
  const related = getRelatedPosts(post, 3);

  const blocks = post.content;
  // CTA högt upp: efter första stycket. CTA i mitten: ca 50 % in, före ett h2.
  const topIndex = blocks.findIndex((b) => b.type === "p");
  const midTarget = Math.floor(blocks.length / 2);
  let midIndex = -1;
  for (let i = midTarget; i < blocks.length; i++) {
    if (blocks[i].type === "h2" && i > topIndex + 2) {
      midIndex = i;
      break;
    }
  }
  if (midIndex === -1 && blocks.length > topIndex + 4) midIndex = blocks.length - 1;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 py-12 pb-28 md:pb-32">
        <Link to="/blogg" className="text-sm text-muted-foreground hover:text-primary">
          ← Tillbaka till bloggen
        </Link>
        <article className="mt-6">
          <time className="text-xs uppercase tracking-wide text-muted-foreground">
            {formatDate(post.date)}
          </time>
          <h1 className="mt-2 text-2xl md:text-4xl font-semibold tracking-tight">
            {post.title}
          </h1>
          <div className="mt-8 space-y-6 text-base leading-relaxed text-foreground">
            {blocks.map((block: BlogPost["content"][number], i: number) => (
              <div key={i} className="space-y-6">
                {block.type === "h2" ? (
                  <h2 className="text-lg md:text-xl font-semibold tracking-tight">{block.text}</h2>
                ) : (
                  <p>{renderInlineLinks(block.text)}</p>
                )}
                {block.sourceTopic ? <SkatteverketSource topic={block.sourceTopic} /> : null}
                {i === topIndex ? <BlogCtaTop slug={post.slug} cta={cta} /> : null}
                {i === topIndex ? <BlogPriceCompare /> : null}
                {i === midIndex ? <BlogShowcase /> : null}
                {i === midIndex ? <BlogCtaMid slug={post.slug} cta={cta} /> : null}
              </div>
            ))}
            <p>{renderInlineLinks(blogKeywordParagraph(post))}</p>
          </div>
        </article>
        {post.faq?.length ? (
          <section className="mt-12">
            <h2 className="text-lg md:text-xl font-semibold tracking-tight">Vanliga frågor</h2>
            <dl className="mt-6 space-y-6">
              {post.faq.map((f: { q: string; a: string }, i: number) => (
                <div key={i} className="border-b border-border pb-4">
                  <dt className="text-base font-semibold text-foreground">{f.q}</dt>
                  <dd className="mt-2 text-base leading-relaxed text-muted-foreground">{f.a}</dd>
                  <BlogFaqCta slug={post.slug} cta={cta} />
                </div>
              ))}
            </dl>
          </section>
        ) : null}
        <div className="mt-12">
          <BlogTrustRow />
        </div>
        <RelatedPosts posts={related} />
        <div className="mt-12">
          <BlogCtaBottom slug={post.slug} cta={cta} />
        </div>
      </main>
      <BlogStickyCta slug={post.slug} cta={cta} />
      <MarketingFooter />
    </div>
  );
}
