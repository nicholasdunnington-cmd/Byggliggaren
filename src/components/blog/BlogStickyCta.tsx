import { useEffect, useState } from "react";
import { CtaPill } from "@/components/CtaPill";
import { trackBlogCta } from "@/components/blog/BlogCta";
import type { BlogCtaConfig } from "@/lib/blog-cta";

/**
 * Smal sticky-bar för desktop på långa blogginlägg.
 * Visas efter att läsaren skrollat en bit. Mobil har redan StickyMobileCta.
 */
export function BlogStickyCta({ slug, cta }: { slug: string; cta: BlogCtaConfig }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const scrolled = window.scrollY;
      const height = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = height > 0 ? scrolled / height : 0;
      setVisible(scrolled > 600 && ratio < 0.92);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <div className="hidden md:block fixed bottom-0 inset-x-0 z-40 border-t border-border bg-background/95 backdrop-blur">
      <div className="mx-auto max-w-4xl px-4 py-3 flex items-center justify-between gap-4">
        <div className="min-w-0 text-sm leading-snug">
          <div className="font-semibold text-foreground [text-wrap:pretty]">
            299 kr/mån per projekt (exkl. moms) · Webb + app ingår
          </div>
          <div className="text-xs text-muted-foreground [text-wrap:pretty]">
            Ingen bindningstid · 20 % rabatt första månaden med koden TESTA20
          </div>
        </div>
        <CtaPill
          to={cta.primary.to}
          size="sm"
          className="shrink-0"
          onClick={() => trackBlogCta(slug, "sticky", cta.primary.to)}
        >
          {cta.primary.label}
        </CtaPill>
      </div>
    </div>
  );
}
