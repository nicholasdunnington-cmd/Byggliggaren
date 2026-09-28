import { BadgeCheck, ShieldCheck } from "lucide-react";
import { CtaPill } from "@/components/CtaPill";
import { MarketingCheck } from "@/components/MarketingCheck";
import { ProjectCounter } from "@/components/ProjectCounter";
import { GoogleReviewCard } from "@/components/GoogleReviewCard";
import { trackBlogCta } from "@/components/blog/BlogCta";
import type { BlogCtaConfig } from "@/lib/blog-cta";
import qrSkylt from "@/assets/hero-qr-checkin.webp";
import narvaroVy from "@/assets/hero-app-webblasare.webp";
import skatteverketLogo from "@/assets/skatteverket-logo.jpg.asset.json";

/** Prisjämförelse ID06-upplägg mot Byggliggaren – siffror i tabell läses, stycken hoppas över. */
export function BlogPriceCompare() {
  const rows: Array<[string, string, string]> = [
    ["Kort och brickor", "ca 400–600 kr per person", "Behövs inte"],
    ["Kortläsare / terminal", "ca 5 000–15 000 kr per plats", "Behövs inte"],
    ["Systemavgift", "Löpande per projekt och person", "299 kr/mån per projekt"],
    ["Kom igång", "Beställning, leverans, utbildning", "10 minuter, QR-kod i mobilen"],
    ["Bindningstid", "Ofta 12 månader", "Ingen"],
  ];

  return (
    <aside className="not-prose rounded-2xl border border-border bg-card p-4 sm:p-5">
      <h2 className="text-base font-semibold tracking-tight text-foreground [text-wrap:pretty]">
        Vad kostar det jämfört med ID06-upplägg?
      </h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="py-2 pr-3 font-semibold text-muted-foreground">Kostnad</th>
              <th className="py-2 pr-3 font-semibold text-muted-foreground">Kort och läsare</th>
              <th className="py-2 font-semibold text-primary">Byggliggaren</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, a, b]) => (
              <tr key={label} className="border-b border-border/60 last:border-0 align-top">
                <td className="py-2 pr-3 font-medium text-foreground">{label}</td>
                <td className="py-2 pr-3 text-muted-foreground">{a}</td>
                <td className="py-2 font-medium text-foreground">{b}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground [text-wrap:pretty]">
        Priser för kort och läsare är marknadsnivåer och varierar mellan leverantörer. Byggliggaren kostar
        299 kr/mån per projekt exkl. moms – oavsett antal personer.
      </p>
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
        <img
          src={skatteverketLogo.url}
          alt="Skatteverket"
          width={110}
          height={28}
          loading="lazy"
          className="h-6 w-auto object-contain"
        />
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
