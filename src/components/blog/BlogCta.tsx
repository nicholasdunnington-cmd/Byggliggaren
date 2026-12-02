import { Link } from "@tanstack/react-router";
import { BadgePercent } from "lucide-react";
import { CtaPill } from "@/components/CtaPill";
import { MarketingCheck } from "@/components/MarketingCheck";
import { QuickStartSignup } from "@/components/QuickStartSignup";
import { trackEvent } from "@/lib/tracker";
import type { BlogCtaConfig } from "@/lib/blog-cta";

export type CtaPlacement = "topp" | "mitt" | "botten" | "sticky" | "faq";

export function trackBlogCta(slug: string, placement: CtaPlacement, target: unknown) {
  const to = String(target);
  void trackEvent("blog_cta_click", `${placement}:${to}`, { slug, placement, target: to });
}

/** Kompakt erbjudandekort direkt efter första stycket. */
export function BlogCtaTop({ slug, cta }: { slug: string; cta: BlogCtaConfig }) {
  return (
    <aside className="not-prose rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-lg font-semibold text-foreground [text-wrap:pretty]">299 kr/mån per projekt</span>
        <span className="text-sm text-muted-foreground">exkl. moms</span>
      </div>
      <ul className="mt-3 grid gap-1.5 text-sm text-muted-foreground sm:grid-cols-2">
        {["Webb + app ingår", "Ingen bindningstid", "QR-incheckning", "Möter Skatteverkets krav"].map((t) => (
          <li key={t} className="flex items-start gap-2">
            <MarketingCheck />
            <span className="[text-wrap:pretty]">{t}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <CtaPill
          to={cta.primary.to}
          size="sm"
          className="max-w-full"
          onClick={() => trackBlogCta(slug, "topp", cta.primary.to)}
        >
          {cta.primary.label}
        </CtaPill>
        <Link
          to={cta.secondary.to}
          className="text-sm font-semibold text-primary underline underline-offset-2 hover:opacity-80"
          onClick={() => trackBlogCta(slug, "topp", cta.secondary.to)}
        >
          {cta.secondary.label}
        </Link>
      </div>
      {cta.offer ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-primary">
          <BadgePercent className="h-4 w-4 shrink-0" />
          <span className="[text-wrap:pretty]">{cta.offer}</span>
        </div>
      ) : null}
      <div className="mt-3">
      </div>
    </aside>
  );
}

/** Köpruta mitt i artikeln: pris, vad som ingår och projektstart direkt i rutan. */
export function BlogCtaMid({ slug }: { slug: string; cta: BlogCtaConfig }) {
  return (
    <aside className="not-prose rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:p-6">
      <h2 className="text-lg font-semibold tracking-tight text-foreground [text-wrap:pretty]">
        Starta din personalliggare idag
      </h2>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="text-base font-semibold text-foreground">299 kr/mån per projekt</span>
        <span className="text-sm text-muted-foreground">exkl. moms · ingen bindningstid</span>
      </div>
      <ul className="mt-3 grid gap-1.5 text-sm text-muted-foreground sm:grid-cols-2">
        {["Möter Skatteverkets krav", "QR-incheckning i mobilen", "Webb + app ingår", "Klart på under 10 minuter"].map((t) => (
          <li key={t} className="flex items-start gap-2">
            <MarketingCheck />
            <span className="[text-wrap:pretty]">{t}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4">
        <QuickStartSignup compact onStart={() => trackBlogCta(slug, "mitt", "/login")} />
      </div>
      <p className="mt-3 text-xs text-muted-foreground [text-wrap:pretty]">
        Ange din e-post så skapar du projektet direkt. Betalning sker först när du aktiverar projektet.
      </p>
    </aside>
  );
}

/** Avslutande CTA-block. */
export function BlogCtaBottom({ slug, cta }: { slug: string; cta: BlogCtaConfig }) {
  return (
    <aside className="not-prose rounded-2xl border border-border bg-muted/50 p-6">
      <h2 className="text-lg font-semibold tracking-tight text-foreground [text-wrap:pretty]">{cta.heading}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground [text-wrap:pretty]">{cta.body}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <CtaPill
          to={cta.primary.to}
          size="sm"
          className="max-w-full"
          onClick={() => trackBlogCta(slug, "botten", cta.primary.to)}
        >
          {cta.primary.label}
        </CtaPill>
        <Link
          to={cta.secondary.to}
          className="text-sm font-semibold text-primary underline underline-offset-2 hover:opacity-80"
          onClick={() => trackBlogCta(slug, "botten", cta.secondary.to)}
        >
          {cta.secondary.label}
        </Link>
      </div>
      <p className="mt-3 text-xs text-muted-foreground [text-wrap:pretty]">
        299 kr/mån per projekt (exkl. moms) · Ingen bindningstid · Rabattkod TESTA20 ger 20 % första månaden
      </p>
    </aside>
  );
}
