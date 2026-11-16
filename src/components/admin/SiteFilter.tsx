import { useEffect, useState } from "react";

export type AdminSite = "all" | "byggliggaren" | "pizza" | "personalloggen";

const KEY = "admin-site-filter";

/** Gemensamt sajtfilter i admin (sparas mellan sidorna). */
export function useAdminSite(): [AdminSite, (s: AdminSite) => void] {
  const [site, setSite] = useState<AdminSite>("all");
  useEffect(() => {
    const read = () => {
      const v = window.localStorage.getItem(KEY);
      if (v === "byggliggaren" || v === "pizza" || v === "personalloggen" || v === "all") setSite(v);
    };
    read();
    window.addEventListener("admin-site-change", read);
    return () => window.removeEventListener("admin-site-change", read);
  }, []);
  return [
    site,
    (s) => {
      setSite(s);
      try { window.localStorage.setItem(KEY, s); } catch { /* ignore */ }
      window.dispatchEvent(new Event("admin-site-change"));
    },
  ];
}

/** Sant om raden tillhör vald sajt. Saknat värde räknas som Byggliggaren. */
export function matchesSite(site: AdminSite, value: string | null | undefined) {
  if (site === "all") return true;
  const v = value === "pizza" || value === "personalloggen" ? value : "byggliggaren";
  return v === site;
}

export function SiteBadge({ value }: { value: string | null | undefined }) {
  const pizza = value === "pizza";
  const restaurant = value === "personalloggen";
  // Restaurangboken: svart bricka som i varumärket; Pizza grön, Bygg blå.
  const cls = restaurant
    ? "bg-foreground text-background"
    : pizza
      ? "bg-success/15 text-success"
      : "bg-primary/10 text-primary";
  return (
    <span className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${cls}`}>
      {restaurant ? "Restaurangboken" : pizza ? "Pizza" : "Bygg"}
    </span>
  );
}

const OPTIONS: { value: AdminSite; label: string }[] = [
  { value: "all", label: "Alla sajter" },
  { value: "byggliggaren", label: "Byggliggaren" },
  { value: "pizza", label: "Pizzaregistret" },
  { value: "personalloggen", label: "Restaurangboken" },
];

export function SiteFilter({ value, onChange }: { value: AdminSite; onChange: (s: AdminSite) => void }) {
  return (
    <div className="inline-flex rounded-md border border-border bg-card p-0.5 text-xs" role="group" aria-label="Sajt">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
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
