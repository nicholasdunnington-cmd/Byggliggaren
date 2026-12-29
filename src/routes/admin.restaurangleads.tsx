import { createFileRoute, Link } from "@tanstack/react-router";
import { DismissLeadButton } from "@/components/admin/DismissLeadButton";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Copy, ExternalLink, Globe, Loader2, Mail, MapPin, Phone, Play, RefreshCw, Star } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  listRestaurantLeads,
  refreshRestaurantLeadSearch,
  setRestaurantLeadStatus,
  startRestaurantLeadSearch,
} from "@/lib/restaurant-leads.functions";
import {
  estimateLeadSearchUsd,
  leadRunMaxItems,
  LEAD_STATUSES,
  LEAD_STATUS_LABELS,
  leadEmailDraft,
  leadMailtoHref,
  LEAD_LINK_TEXT,
  RUN_ACTIVE_STATUSES,
  RUN_STATUS_LABELS,
  SEK_PER_USD,
  type LeadStatus,
} from "@/lib/restaurant-leads";
import { mailHtml } from "@/lib/scb-restaurants";

export const Route = createFileRoute("/admin/restaurangleads")({
  head: () => ({ meta: [{ title: "Restaurangleads – Admin" }, { name: "robots", content: "noindex" }] }),
  component: LeadsPage,
});

type Data = Awaited<ReturnType<typeof listRestaurantLeads>>;
type Lead = Data["leads"][number];

const dateFmt = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "short", timeStyle: "short" });

function LeadsPage() {
  const load = useServerFn(listRestaurantLeads);
  const start = useServerFn(startRestaurantLeadSearch);
  const refresh = useServerFn(refreshRestaurantLeadSearch);
  const setStatus = useServerFn(setRestaurantLeadStatus);

  const [data, setData] = useState<Data | null>(null);
  const [terms, setTerms] = useState("restaurang, pizzeria, café");
  const [location, setLocation] = useState("Stockholm");
  const [maxPerSearch, setMaxPerSearch] = useState(100);
  const [maxReviews, setMaxReviews] = useState(2);
  const [withEmail, setWithEmail] = useState(true);
  const [starting, setStarting] = useState(false);
  const [filter, setFilter] = useState<LeadStatus | "alla">("ny");
  const [onlyEmail, setOnlyEmail] = useState(false);

  const reload = useCallback(async () => {
    try {
      setData(await load());
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte läsa leads");
    }
  }, [load]);

  useEffect(() => {
    reload();
  }, [reload]);

  const activeRun = data?.runs.find((r) => RUN_ACTIVE_STATUSES.has(r.status));

  // Kolla pågående körning var 10:e sekund tills den är klar.
  useEffect(() => {
    if (!activeRun) return;
    let cancelled = false;
    const tick = async () => {
      try {
        const res = await refresh({ data: { id: activeRun.id } });
        if (cancelled) return;
        if (res.status === "SUCCEEDED" && "imported" in res) {
          toast.success(`Sökningen är klar: ${res.new} nya av ${res.imported} träffar.`);
        } else if (!RUN_ACTIVE_STATUSES.has(res.status)) {
          toast.error(`Sökningen avslutades: ${RUN_STATUS_LABELS[res.status] ?? res.status}`);
        }
        if (!RUN_ACTIVE_STATUSES.has(res.status)) await reload();
      } catch (e: any) {
        if (!cancelled) toast.error(e?.message ?? "Kunde inte kolla sökningen");
      }
    };
    const t = setInterval(tick, 10_000);
    tick();
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [activeRun?.id, refresh, reload]);

  const termList = terms.split(",").map((t) => t.trim()).filter(Boolean);
  const estimateSek = Math.ceil(estimateLeadSearchUsd({ searchTerms: termList, maxPerSearch, withEmail }) * SEK_PER_USD);

  async function onStart() {
    setStarting(true);
    try {
      await start({ data: { searchTerms: termList, location, maxPerSearch, maxReviews, withEmail } });
      toast.success("Sökningen har startat. Det brukar ta några minuter.");
      await reload();
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte starta sökningen");
    } finally {
      setStarting(false);
    }
  }

  async function changeStatus(lead: Lead, status: LeadStatus) {
    setData((d) => d && { ...d, leads: d.leads.map((l) => (l.id === lead.id ? { ...l, status } : l)) });
    try {
      await setStatus({ data: { id: lead.id, status } });
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte spara status");
      reload();
    }
  }

  const counts = useMemo(() => {
    const c: Record<string, number> = { alla: data?.leads.length ?? 0 };
    for (const l of data?.leads ?? []) c[l.status] = (c[l.status] ?? 0) + 1;
    return c;
  }, [data]);

  const visible = (data?.leads ?? []).filter((l) => (filter === "alla" || l.status === filter) && (!onlyEmail || l.email));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Restaurangleads</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Sök fram restauranger med få recensioner på Google Maps – ofta nyöppnade ställen – och kontakta dem om Restaurangboken.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Nya restauranger senaste veckan (SCB)</CardTitle>
          <CardDescription>Se de senaste nytillkomna restaurangerna och öppna deras färdiga mejl. Listan med befintliga restauranger finns kvar på samma sida.</CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild><Link to="/admin/nya-restauranger" search={{ period: "week" }}><Mail className="h-4 w-4" />Visa och mejla nya restauranger</Link></Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ny sökning</CardTitle>
          <CardDescription>Körs i ditt Apify-konto. Träffarna sparas här automatiskt när sökningen är klar.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="lead-terms">Sökord (kommaseparerade)</Label>
              <Input id="lead-terms" value={terms} onChange={(e) => setTerms(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lead-location">Ort</Label>
              <Input id="lead-location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Stockholm" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lead-max">Träffar per sökord</Label>
              <Input id="lead-max" type="number" min={1} max={100} value={maxPerSearch} onChange={(e) => setMaxPerSearch(Number(e.target.value))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lead-reviews">Högst antal recensioner (0–2, alltså färre än 3)</Label>
              <Input id="lead-reviews" type="number" min={0} max={2} value={maxReviews} onChange={(e) => setMaxReviews(Number(e.target.value))} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="lead-email" checked={withEmail} onCheckedChange={setWithEmail} />
            <Label htmlFor="lead-email">Leta upp e-post på deras hemsida</Label>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={onStart} disabled={starting || !!activeRun || !termList.length || !location.trim()}>
              {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              Starta sökning
            </Button>
            <span className="text-sm text-muted-foreground">
              Upp till {leadRunMaxItems({ searchTerms: termList, maxPerSearch: maxPerSearch || 0 })} ställen (max 100 per körning), ca {estimateSek} kr hos Apify.
            </span>
          </div>
        </CardContent>
      </Card>

      {data && data.runs.length > 0 && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Senaste sökningar</CardTitle>
            <Button variant="ghost" size="sm" onClick={reload} aria-label="Uppdatera">
              <RefreshCw className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.runs.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm border-b border-border pb-2 last:border-0">
                <Badge variant={r.status === "SUCCEEDED" ? "secondary" : RUN_ACTIVE_STATUSES.has(r.status) ? "default" : "destructive"}>
                  {RUN_ACTIVE_STATUSES.has(r.status) && <Loader2 className="h-3 w-3 animate-spin mr-1" />}
                  {RUN_STATUS_LABELS[r.status] ?? r.status}
                </Badge>
                <span className="font-medium">{r.search_terms.join(", ")}</span>
                <span className="text-muted-foreground">i {r.location}</span>
                <span className="text-muted-foreground">{dateFmt.format(new Date(r.started_at))}</span>
                {r.status === "SUCCEEDED" && (
                  <span className="text-muted-foreground">
                    {r.new_count} nya · {r.imported_count} sparade av {r.found_count} hittade
                  </span>
                )}
                {r.cost_usd != null && <span className="text-muted-foreground">ca {Math.ceil(Number(r.cost_usd) * SEK_PER_USD)} kr</span>}
                {r.error && <span className="text-destructive w-full">{r.error}</span>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {(["alla", ...LEAD_STATUSES] as const).map((s) => (
            <Button key={s} size="sm" variant={filter === s ? "default" : "outline"} onClick={() => setFilter(s)}>
              {s === "alla" ? "Alla" : LEAD_STATUS_LABELS[s]} ({counts[s] ?? 0})
            </Button>
          ))}
          <div className="flex items-center gap-2 sm:ml-auto">
            <Switch id="only-email" checked={onlyEmail} onCheckedChange={setOnlyEmail} />
            <Label htmlFor="only-email">Bara med e-post</Label>
          </div>
        </div>

        {!data ? (
          <p className="text-sm text-muted-foreground">Laddar…</p>
        ) : visible.length === 0 ? (
          <p className="text-sm text-muted-foreground">Inga restauranger här än. Starta en sökning ovan.</p>
        ) : (
          <div className="space-y-2">
            {visible.map((lead) => (
              <LeadCard key={lead.id} lead={lead} onStatus={(s) => changeStatus(lead, s)} onRemoved={() => void reload()} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function LeadCard({ lead, onStatus, onRemoved }: { lead: Lead; onStatus: (s: LeadStatus) => void; onRemoved: () => void }) {
  const blocked = lead.status === "avregistrerad";
  return (
    <Card>
      <CardContent className="p-4 space-y-2">
        <div className="flex flex-wrap items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{lead.name}</div>
            <div className="text-sm text-muted-foreground">
              {[lead.category, lead.city].filter(Boolean).join(" · ")}
              {" · "}
              <Star className="inline h-3 w-3 -mt-0.5" /> {lead.reviews_count ?? 0} recensioner
              {" · hittad "}
              {dateFmt.format(new Date(lead.first_seen_at))}
            </div>
          </div>
          <select
            aria-label={`Status för ${lead.name}`}
            value={lead.status}
            onChange={(e) => onStatus(e.target.value as LeadStatus)}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          >
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>
                {LEAD_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <DismissLeadButton source="restaurang_maps" id={lead.id} name={lead.name} onChange={onRemoved} />
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {lead.email && (
            <span className="inline-flex items-center gap-1 break-all">
              <Mail className="h-3.5 w-3.5 shrink-0" /> {lead.email}
            </span>
          )}
          {lead.phone && (
            <a href={`tel:${lead.phone}`} className="inline-flex items-center gap-1 hover:underline">
              <Phone className="h-3.5 w-3.5" /> {lead.phone}
            </a>
          )}
          {lead.website && (
            <a href={lead.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
              <Globe className="h-3.5 w-3.5" /> Hemsida
            </a>
          )}
          {lead.maps_url && (
            <a href={lead.maps_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
              <MapPin className="h-3.5 w-3.5" /> Google Maps <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
        {lead.email && !blocked && (
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <a
                href={leadMailtoHref(lead)}
                onClick={() => {
                  // Gmail och Outlook i iPhone kan slå ihop styckena i förifyllda mejl; texten läggs även i urklipp.
                  void navigator.clipboard?.writeText(leadEmailDraft(lead).body)
                    .then(() => toast.success("Texten är även kopierad – klistra in den om styckena slagits ihop"))
                    .catch(() => {});
                  if (lead.status === "ny") onStatus("kontaktad");
                }}
              >
                <Mail className="h-4 w-4" /> Skapa mejl
              </a>
            </Button>
            <Button size="sm" variant="outline" title="Kopiera mejlet med stycken och klickbar länk" onClick={async () => {
              const { body } = leadEmailDraft(lead);
              try {
                if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
                  await navigator.clipboard.write([new ClipboardItem({
                    "text/plain": new Blob([body], { type: "text/plain" }),
                    "text/html": new Blob([mailHtml(body, LEAD_LINK_TEXT)], { type: "text/html" }),
                  })]);
                } else await navigator.clipboard.writeText(body);
                toast.success("Mejltexten är kopierad med stycken och klickbar länk");
                if (lead.status === "ny") onStatus("kontaktad");
              } catch { toast.error("Kunde inte kopiera"); }
            }}>
              <Copy className="h-4 w-4" /> Kopiera
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
