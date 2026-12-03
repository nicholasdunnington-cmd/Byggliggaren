import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Mail, Phone, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { statusLabel } from "@/lib/lead-followups";
import { WARM_LOOKBACK_DAYS, durationLabel } from "@/lib/warm-leads";
import { getWarmLeads } from "@/lib/warm-leads.functions";

const whenFmt = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" });
const dayFmt = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "short", timeZone: "Europe/Stockholm" });

/** Ringlista: de som fått ett utskick, kommit in via länken, stannat minst en minut och klickat runt. */
export function WarmLeads() {
  const fetchLeads = useServerFn(getWarmLeads);
  const { data, isLoading, isFetching, error, refetch } = useQuery({ queryKey: ["warm-leads"], queryFn: () => fetchLeads(), staleTime: 60_000 });

  if (isLoading) return <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Läser besöken…</p>;
  if (error) return <p className="text-sm text-destructive">Listan kunde inte läsas. Försök igen.</p>;
  const leads = data?.leads ?? [];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <p className="min-w-0 text-sm text-muted-foreground">
          {leads.length ? `${leads.length} att ringa` : "Ingen att ringa ännu"} · {data?.visitors ?? 0} mottagare har klickat på en länk de senaste {WARM_LOOKBACK_DAYS} dagarna
        </p>
        <Button type="button" variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching} className="shrink-0 gap-2">
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /> Uppdatera
        </Button>
      </div>

      {!leads.length && (
        <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
          Här hamnar den som fått ett mejl, klickat på länken, varit aktiv på sajten i minst en minut och öppnat mer än en sida eller klickat på något.
          Listan fylls på från och med de utskick som går ut efter nästa publicering – tidigare mejl hade ingen märkt länk.
        </p>
      )}

      <ul className="space-y-2">
        {leads.map((l) => (
          <li key={l.key} className="rounded-md border border-border bg-card p-3">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{l.name}</p>
                <p className="truncate text-xs text-muted-foreground">{[l.company, l.city].filter(Boolean).join(" · ") || "\u00a0"}</p>
              </div>
              <Badge variant="secondary" className="shrink-0 text-[11px]">{l.sourceLabel}</Badge>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
              {l.phone ? (
                <a href={`tel:${l.phone.replace(/[^\d+]/g, "")}`} className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground">
                  <Phone className="h-4 w-4" /> {l.phone}
                </a>
              ) : (
                <span className="inline-flex h-10 items-center gap-2 rounded-md border border-border px-3 text-sm text-muted-foreground"><Phone className="h-4 w-4" /> Telefonnummer saknas i listan</span>
              )}
              {l.email && <a href={`mailto:${l.email}`} className="inline-flex min-w-0 items-center gap-1.5 text-sm text-primary underline-offset-2 hover:underline"><Mail className="h-4 w-4 shrink-0" /><span className="truncate">{l.email}</span></a>}
            </div>

            <p className="mt-2 text-xs text-foreground">
              <strong className="font-semibold">{durationLabel(l.activeMs)}</strong> på sajten · {l.pages.length} {l.pages.length === 1 ? "sida" : "sidor"} · {l.clicks} klick · senast {whenFmt.format(new Date(l.lastVisit))}
            </p>
            <p className="mt-0.5 break-words text-xs text-muted-foreground">
              {l.pages.join("  ·  ")}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {l.sentAt ? `Mejl skickat ${dayFmt.format(new Date(l.sentAt))}` : "Mejl skickat"}{l.status ? ` · ${statusLabel(l.status)}` : ""}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
