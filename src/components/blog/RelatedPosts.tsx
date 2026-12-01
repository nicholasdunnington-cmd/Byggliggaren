import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { BlogPost } from "@/lib/blog-posts";
import { formatDate } from "@/lib/blog-posts";

/** Relaterad läsning + länkar till huvudsidorna, så inlägget inte blir en dead end. */
export function RelatedPosts({ posts }: { posts: BlogPost[] }) {
  if (!posts.length) return null;
  return (
    <section className="mt-12">
      <h2 className="text-lg md:text-xl font-semibold tracking-tight">Relaterad läsning</h2>
      <ul className="mt-4 grid gap-3">
        {posts.map((p) => (
          <li key={p.slug}>
            <Link
              to="/blogg/$slug"
              params={{ slug: p.slug }}
              className="group block rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent/50"
            >
              <span className="text-xs uppercase tracking-wide text-muted-foreground">{formatDate(p.date)}</span>
              <span className="mt-1 block font-semibold text-foreground [text-wrap:pretty]">{p.title}</span>
              <span className="mt-1 block text-sm text-muted-foreground [text-wrap:pretty]">{p.excerpt}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        <Link to="/personalliggare-bygg" className="inline-flex items-center gap-1 font-semibold text-primary hover:opacity-80">
          Personalliggare bygg <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link to="/elektronisk-personalliggare" className="inline-flex items-center gap-1 font-semibold text-primary hover:opacity-80">
          Elektronisk personalliggare <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link to="/krav" className="inline-flex items-center gap-1 font-semibold text-primary hover:opacity-80">
          Skatteverkets krav på personalliggare <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
