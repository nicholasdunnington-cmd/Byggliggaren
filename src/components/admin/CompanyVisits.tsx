import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Building2, ExternalLink, Search } from "lucide-react";
import { getCompanyVisits } from "@/lib/company-visits.functions";

const RANGES = [
  { label: "7 dagar", days: 7 },
  { label: "30 dagar", days: 30 },
  { label: "90 dagar", days: 90 },
];

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("sv-SE", { day: "numeric", month: "short" });
}

export function CompanyVisits() {
  const [days, setDays] = useState(30);
  const [query, setQuery] = useState("");
  const fetchVisits = useServerFn(getCompanyVisits);

  const { data, isLoading, error } = useQuery({
    queryKey: ["company-visits", days],
    queryFn: () => fetchVisits({ data: { days } }),
  });

  const companies = (data?.companies ?? []).filter((c) =>
    query.trim() ? c.org.toLowerCase().includes(query.trim().toLowerCase()) : true,
  );

  return (
    <section className="rounded-xl border border-border bg-surface p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
            <Building2 className="h-5 w-5 text-brand-accent" />
            Företagsbesök
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Vilka företag och organisationer som besökt sajten, baserat på nätverksägare. Privata
            bredbands- och mobilabonnenter filtreras bort och inga personuppgifter samlas in.
          </p>
        </div>
        <div className="flex gap-1.5">
          {RANGES.map((r) => (
            <button
              key={r.days}
              type="button"
              onClick={() => setDays(r.days)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                days === r.days
                  ? "bg-primary text-primary-foreground"
                  : "border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-lg border border-border px-3 py-2">
        <Search className="h-4 w-4 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Sök företag"
          className="w-full bg-transparent text-sm outline-none"
        />
      </div>

      {isLoading && <p className="mt-4 text-sm text-muted-foreground">Hämtar besök…</p>}
      {error && (
        <p className="mt-4 text-sm text-destructive">
          Kunde inte hämta företagsbesök: {error instanceof Error ? error.message : "okänt fel"}
        </p>
      )}

      {data && companies.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          Inga företagsbesök identifierade i perioden. Nya besök identifieras löpande från och med nu.
        </p>
      )}

      {companies.length > 0 && (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Företag</th>
                <th className="py-2 pr-3 font-medium">Besök</th>
                <th className="py-2 pr-3 font-medium">Sessioner</th>
                <th className="py-2 pr-3 font-medium">Plats</th>
                <th className="py-2 pr-3 font-medium">Sidor</th>
                <th className="py-2 pr-3 font-medium">Senast</th>
                <th className="py-2 font-medium" />
              </tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <tr key={c.org} className="border-b border-border/60 align-top">
                  <td className="py-2.5 pr-3 font-medium text-foreground">{c.org}</td>
                  <td className="py-2.5 pr-3">{c.visits}</td>
                  <td className="py-2.5 pr-3">{c.sessions}</td>
                  <td className="py-2.5 pr-3 text-muted-foreground">
                    {[c.city, c.country].filter(Boolean).join(", ") || "–"}
                  </td>
                  <td className="py-2.5 pr-3 text-muted-foreground">
                    {c.paths.map((p) => (
                      <div key={p.path}>
                        {p.path} <span className="opacity-60">({p.count})</span>
                      </div>
                    ))}
                  </td>
                  <td className="py-2.5 pr-3 text-muted-foreground">{fmtDate(c.lastSeen)}</td>
                  <td className="py-2.5">
                    <a
                      href={`https://www.google.com/search?q=${encodeURIComponent(`${c.searchName} kontakt e-post`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline"
                    >
                      Sök kontakt <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
