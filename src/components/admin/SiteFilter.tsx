import { useEffect, useState } from "react";

export type AdminSite = "all" | "byggliggaren" | "personalloggen" | "entreprenadkoll";

export function adminSiteValue(value: string | null): AdminSite {
  return value === "byggliggaren" || value === "personalloggen" || value === "entreprenadkoll" ? value : "all";
}

const KEY = "admin-site-filter";

/** Sparar valt sajtfilter i webbläsaren och meddelar öppna vyer. */
export function saveAdminSite(s: AdminSite) {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(KEY, s); } catch { /* ignore */ }
  window.dispatchEvent(new Event("admin-site-change"));
}

/** Gemensamt sajtfilter i admin (sparas mellan sidorna). */
export function useAdminSite(): [AdminSite, (s: AdminSite) => void] {
  const [site, setSite] = useState<AdminSite>("all");
  useEffect(() => {
    const read = () => {
      const v = window.localStorage.getItem(KEY);
      setSite(adminSiteValue(v));
    };
    read();
    window.addEventListener("admin-site-change", read);
    return () => window.removeEventListener("admin-site-change", read);
  }, []);
  return [
    site,
    (s) => {
      setSite(s);
      saveAdminSite(s);
    },
  ];
}

/** Sant om raden tillhör vald sajt. Saknat värde räknas som Byggliggaren. */
export function matchesSite(site: AdminSite, value: string | null | undefined) {
  if (value === "pizza") return false;
  if (site === "all") return true;
  const v = value === "entreprenadkoll" || value === "personalloggen" ? value : "byggliggaren";
  return v === site;
}

export function SiteBadge({ value }: { value: string | null | undefined }) {
  const ek = value === "entreprenadkoll";
  const restaurant = value === "personalloggen";
  // Entreprenadkoll använder sin isolerade gula profil.
  const cls = restaurant
    ? "bg-foreground text-background"
    : ek
      ? "ha-theme bg-primary text-primary-foreground"
      : "bg-admin-construction/10 text-admin-construction";
  return (
    <span className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${cls}`}>
      {restaurant ? "Restaurangboken" : ek ? "Entreprenadkoll" : "Bygg"}
    </span>
  );
}

const OPTIONS: { value: AdminSite; label: string }[] = [
  { value: "all", label: "Alla sajter" },
  { value: "byggliggaren", label: "Byggliggaren" },
  { value: "personalloggen", label: "Restaurangboken" },
  { value: "entreprenadkoll", label: "Entreprenadkoll" },
];

export function SiteFilter({ value, onChange }: { value: AdminSite; onChange: (s: AdminSite) => void }) {
  return (
    <div className="inline-flex max-w-full flex-wrap rounded-md border border-border bg-card p-0.5 text-xs" role="group" aria-label="Sajt">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={
            value === o.value
              ? "rounded px-2.5 py-1 font-semibold bg-primary text-primary-foreground"
              : "rounded px-2.5 py-1 text-muted-foreground hover:text-foreground"
          }
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
