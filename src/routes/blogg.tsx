import { createFileRoute, Link } from "@tanstack/react-router";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { BLOG_POSTS, formatDate } from "@/lib/blog-posts";
import { listAutoPosts } from "@/lib/auto-blog.functions";
import { getSiteBrand } from "@/lib/site-brand";
import { BrandBlogList, brandBlogListHead } from "@/components/brand-blog/BrandBlog";
import { RESTAURANT_GUIDES } from "@/lib/restaurant-guides";
import { getIsEntreprenadkollLegalSite } from "@/lib/entreprenadkoll-site";
import { EK_BLOG_POSTS, ekBlogHead } from "@/lib/entreprenadkoll-blog";
import { EkBlogList, EkBlogNotFound } from "@/components/entreprenadkoll/EkBlog";

export const Route = createFileRoute("/blogg")({
  validateSearch: (search: Record<string, unknown>): { site?: string } => typeof search["site"] === "string" ? { site: search["site"] } : {},
  loaderDeps: ({ search }) => ({ site: search.site }),
  loader: async ({ deps }) => {
    const brand = getSiteBrand();
    if (getIsEntreprenadkollLegalSite(deps.site)) return { posts: [...EK_BLOG_POSTS], brand, isEk: true };
    if (brand !== "byggliggaren") {
      if (brand === "personalloggen" && typeof window === "undefined") {
        import("@/lib/indexnow-auto.server").then((m) => m.maybePingFreshPosts("personalloggen")).catch(() => {});
      }
      const auto = await listAutoPosts({ data: { site: brand } });
      const guides = brand === "personalloggen" ? RESTAURANT_GUIDES : [];
      const posts = [...guides, ...auto.filter((post) => !guides.some((guide) => guide.slug === post.slug))]
        .map((p) => ({ slug: p.slug, title: p.title, date: p.date, excerpt: p.excerpt }))
        .sort((a, b) => b.date.localeCompare(a.date));
      return { posts, brand, isEk: false };
    }
    if (typeof window === "undefined") {
      import("@/lib/indexnow-auto.server")
        .then((m) => m.maybePingFreshPosts())
        .catch(() => {});
    }
    const auto = await listAutoPosts({ data: { site: "byggliggaren" } });
    const posts = [...BLOG_POSTS, ...auto]
      .map((p) => ({ slug: p.slug, title: p.title, date: p.date, excerpt: p.excerpt }))
      .sort((a, b) => b.date.localeCompare(a.date));
    return { posts, brand, isEk: false };
  },
  head: ({ loaderData }) => loaderData?.isEk ? ekBlogHead() : loaderData && loaderData.brand !== "byggliggaren" ? brandBlogListHead(loaderData.brand, loaderData.posts) : ({
    meta: [
      { title: "Blogg | Byggliggaren" },
      { name: "description", content: "Artiklar och nyheter om elektronisk personalliggare, Skatteverkets krav och byggbranschen." },
      { property: "og:title", content: "Blogg | Byggliggaren" },
      { property: "og:description", content: "Artiklar om elektronisk personalliggare och byggbranschen." },
      { property: "og:url", content: "https://byggliggaren.com/blogg" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/blogg" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "Byggliggaren blogg",
          url: "https://byggliggaren.com/blogg",
          description: "Artiklar om elektronisk personalliggare, Skatteverkets krav och byggbranschen.",
          blogPost: (loaderData?.posts ?? []).map((post) => ({
            "@type": "BlogPosting",
            headline: post.title,
            datePublished: post.date,
            url: `https://byggliggaren.com/blogg/${post.slug}`,
          })),
        }),
      },
    ],
  }),

  component: BloggPage,
  notFoundComponent: EkBlogNotFound,
  errorComponent: () => <main className="mx-auto max-w-3xl px-4 py-12"><h1 className="text-2xl font-semibold">Bloggen kunde inte laddas</h1><p className="mt-4">Försök att ladda om sidan.</p></main>,
});

function BloggPage() {
  const { posts, brand, isEk } = Route.useLoaderData();
  if (isEk) return <EkBlogList />;
  if (brand !== "byggliggaren") return <BrandBlogList site={brand} posts={posts} />;
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 py-12">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Blogg</h1>
        <p className="mt-4 text-muted-foreground">
          Artiklar om digital personalliggare, Skatteverkets krav och tips för byggbranschen.
        </p>

        <ul className="mt-10 space-y-8">
          {posts.map((post) => (
            <li key={post.slug} className="border-b border-border pb-8 last:border-b-0">
              <article>
                <time className="text-xs uppercase tracking-wide text-muted-foreground">
                  {formatDate(post.date)}
                </time>
                <h2 className="mt-2 text-lg md:text-xl font-semibold tracking-tight">
                  <Link
                    to="/blogg/$slug"
                    params={{ slug: post.slug }}
                    className="hover:text-primary transition-colors"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-3 text-muted-foreground">{post.excerpt}</p>
                <Link
                  to="/blogg/$slug"
                  params={{ slug: post.slug }}
                  className="mt-4 inline-block text-sm font-medium text-primary hover:underline"
                >
                  Läs mer →
                </Link>
              </article>
            </li>
          ))}
        </ul>
      </main>
      <MarketingFooter />
    </div>
  );
}
