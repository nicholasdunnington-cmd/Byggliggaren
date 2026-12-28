import byggLoadingLogo from "@/assets/byggliggaren-loading-logo-transparent-3x.png";
import pizzaLoadingLogo from "@/assets/pizza-loading-logo.png";
import loggenLoadingLogo from "@/assets/personalloggen-loading-logo.png.asset.json";
import { getSiteBrand } from "@/lib/site-brand";
import { RestaurantStartupMark } from "@/components/personalloggen/RestaurantBrand";

const LOGOS: Record<string, string> = {
  pizza: pizzaLoadingLogo,
  personalloggen: loggenLoadingLogo.url,
  byggliggaren: byggLoadingLogo,
};

export function ByggLoadingRing() {
  return (
    <svg
      width={28}
      height={28}
      viewBox="0 0 40 40"
      className="motion-safe:animate-spin text-brand-accent"
      aria-hidden
    >
      <circle cx="20" cy="20" r="16" fill="none" stroke="var(--color-border)" strokeWidth="3.5" />
      <circle
        cx="20"
        cy="20"
        r="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray="30 100"
        strokeDashoffset="2"
      />
    </svg>
  );
}

export function AppLoadingMark({ label = "Laddar…", brand }: { label?: string; brand?: string }) {
  if (brand === "entreprenadkoll") return (
    <div role="status" aria-label={label} className="ek-auth-loading-mark">
      <img src="/entreprenadkoll-appikon.svg" alt="" width={192} height={192} />
      <svg width={24} height={24} viewBox="0 0 40 40" className="motion-safe:animate-spin" aria-hidden="true">
        <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth="2" />
        <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" pathLength={100} strokeDasharray="28 100" />
      </svg>
      <span className="sr-only">{label}</span>
    </div>
  );
  const site = brand ?? getSiteBrand();
  if (site === "personalloggen") return <div role="status" aria-label={label}><RestaurantStartupMark /><span className="sr-only">{label}</span></div>;
  const wide = site === "byggliggaren";
  return (
    <div
      role="status"
      data-loading-brand={site}
      aria-label={label}
      className={`flex flex-col items-center justify-center bg-transparent ${wide ? "gap-[16px]" : "gap-3"}`}
    >
      <img
        src={LOGOS[site] ?? byggLoadingLogo}
        alt=""
        width={wide ? 200 : 72}
        height={wide ? 76 : 72}
        className={
          wide
            ? "h-auto w-[200px] max-w-[58vw] object-contain"
            : `h-[72px] w-[72px] object-contain ${site === "pizza" ? "rounded-[16px]" : ""}`
        }
      />
      {/* Diskret snurrande ring: en färgad kvart-båge (primary) mot en
          neutral bana. Färgerna hämtas från sitens design­token­er så att
          indikatorn känns ihop med resten av varumärket. */}
      {wide ? (
        <ByggLoadingRing />
      ) : (
        <svg width={30} height={30} viewBox="0 0 40 40" className="animate-spin text-primary" aria-hidden>
          <circle cx="20" cy="20" r="16" fill="none" stroke="var(--color-border)" strokeWidth="4" />
          <circle cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" pathLength={100} strokeDasharray="28 100" strokeDashoffset="2" />
        </svg>
      )}
      <span className="sr-only">{label}</span>
    </div>
  );
}
