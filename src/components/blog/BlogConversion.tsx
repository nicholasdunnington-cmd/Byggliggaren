import { BadgeCheck, ShieldCheck } from "lucide-react";
import { CtaPill } from "@/components/CtaPill";
import { MarketingCheck } from "@/components/MarketingCheck";
import { ProjectCounter } from "@/components/ProjectCounter";
import { GoogleReviewCard } from "@/components/GoogleReviewCard";
import { trackBlogCta } from "@/components/blog/BlogCta";
import type { BlogCtaConfig } from "@/lib/blog-cta";
import qrSkylt from "@/assets/hero-qr-checkin.webp";
import narvaroVy from "@/assets/hero-app-webblasare.webp";

/** Factual product pricing, without comparisons with other suppliers. */
export function BlogPriceCompare() {
  return (
    <aside className="not-prose rounded-lg border border-border bg-card p-4 sm:p-5">
      <h2 className="text-base font-semibold text-foreground">Vad ingår hos Byggliggaren?</h2>
      <p className="mt-2 text-sm text-muted-foreground">299 kr/mån per aktivt projekt exkl. moms. Ingen bindningstid eller uppstartsavgift.</p>
      <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
        {["QR-incheckning i mobilen", "Webb och installerbar app", "Obegränsat antal personer och företag", "Historik och rapporter"].map((text) => (
          <li key={text} className="flex items-start gap-2"><MarketingCheck /><span>{text}</span></li>
        ))}
      </ul>
    </aside>
  );
}

/** Trygghetsrad: Skatteverkets krav, Google-betyg och antal aktiva projekt. */
export function BlogTrustRow() {
  return (
    <aside className="not-prose grid gap-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-border bg-muted/40 p-4">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
          <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
          Möter Skatteverkets krav
        </span>
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
          <BadgeCheck className="h-4 w-4 shrink-0 text-primary" />
          Arkivering i två år
        </span>
        <ProjectCounter />
      </div>
      <GoogleReviewCard />
    </aside>
  );
}

/** "Så här ser det ut" – QR-skylt och närvarovy. */
export function BlogShowcase() {
  return (
    <aside className="not-prose rounded-2xl border border-border bg-card p-4 sm:p-5">
      <h2 className="text-base font-semibold tracking-tight text-foreground [text-wrap:pretty]">
        Så här ser det ut i praktiken
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <figure>
          <img
            src={qrSkylt}
            alt="QR-skylt för incheckning i personalliggaren på byggarbetsplatsen"
            loading="lazy"
            className="w-full rounded-xl border border-border object-cover"
          />
          <figcaption className="mt-2 text-xs text-muted-foreground [text-wrap:pretty]">
            QR-skylten sätts upp vid entrén – personalen skannar med mobilkameran.
          </figcaption>
        </figure>
        <figure>
          <img
            src={narvaroVy}
            alt="Närvarovyn med incheckad personal i elektronisk personalliggare"
            loading="lazy"
            className="w-full rounded-xl border border-border object-cover"
          />
          <figcaption className="mt-2 text-xs text-muted-foreground [text-wrap:pretty]">
            Närvaron uppdateras direkt och kan visas för Skatteverket på plats.
          </figcaption>
        </figure>
      </div>
      <ul className="mt-4 grid gap-1.5 text-sm text-muted-foreground sm:grid-cols-2">
        {["Inga kort eller kortläsare", "Webb + app ingår", "Historik och export", "Inspektionsläge på plats"].map(
          (t) => (
            <li key={t} className="flex items-start gap-2">
              <MarketingCheck />
              <span className="[text-wrap:pretty]">{t}</span>
            </li>
          ),
        )}
      </ul>
    </aside>
  );
}

/** Liten väg vidare direkt under en FAQ-fråga. */
export function BlogFaqCta({ slug, cta }: { slug: string; cta: BlogCtaConfig }) {
  return (
    <div className="mt-3">
      <CtaPill
        to={cta.primary.to}
        size="sm"
        className="max-w-full"
        onClick={() => trackBlogCta(slug, "faq", cta.primary.to)}
      >
        {cta.primary.label}
      </CtaPill>
    </div>
  );
}
