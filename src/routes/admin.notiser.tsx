import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Fragment, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ChevronDown, Clock, ShieldAlert, Star, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { usesBellInApp } from "@/lib/app-bell-notices";
import {
  adminNoticeOverview,
  getNoticeSettingsAdmin,
  saveNoticeSettings,
} from "@/lib/notices.functions";
import {
  ACTIVE_NOTICE_CATALOG,
  COUPON_NOTICE_SITES,
  DEFAULT_NOTICE_SETTINGS,
  EVENT_LABELS,
  NOTICE_LABELS,
  NOTICE_PLATFORMS,
  NOTICE_SITES,
  noticeForSite,
  noticeOnForSite,
  patchNoticeSite,
  setNoticeSiteEnabled,
  type ManagedNoticeId,
  type NoticeCommon,
  type NoticeMeta,
  type NoticeSettings,
  type NoticeSite,
  type NoticeSiteOverride,
} from "@/lib/notice-settings";
import { decideNotice, EMPTY_HISTORY, stockholmDate } from "@/lib/notice-rules";
import { Switch } from "@/components/ui/switch";

const SITE_IDS = NOTICE_SITES.map((s) => s.id);

export const Route = createFileRoute("/admin/notiser")({
  validateSearch: (search: Record<string, unknown>): { sajt?: NoticeSite } => {
    const v = search["sajt"];
    return SITE_IDS.includes(v as NoticeSite) ? { sajt: v as NoticeSite } : {};
  },
  head: () => ({
    meta: [
      { title: "Popuper och notiser – Admin" },
      { name: "description", content: "Styr popuper och notiser sajt för sajt: Byggliggaren, Restaurangboken och Entreprenadkoll, på webb och i app." },
      { property: "og:title", content: "Popuper och notiser – Admin" },
      { property: "og:description", content: "Välj sajt och styr när varje notis visas, på webb eller i app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NoticesAdmin,
});

function fmt(iso: string | null) {
  if (!iso) return "–";
  return new Date(iso).toLocaleString("sv-SE", {
    year: "2-digit", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}

const DAY = 86_400_000;
function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  return new Date(d.getTime() + n * DAY).toISOString().slice(0, 10);
}
function shortDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("sv-SE", { day: "numeric", month: "short" });
}

type Stats = Record<string, number>;
type SiteCfg = NoticeCommon & NoticeSiteOverride;

function NoticesAdmin() {
  const { sajt } = Route.useSearch();
  const navigate = Route.useNavigate();
  const site: NoticeSite = sajt ?? "byggliggaren";
  const siteLabel = NOTICE_SITES.find((x) => x.id === site)?.label ?? "";

  const load = useServerFn(getNoticeSettingsAdmin);
  const save = useServerFn(saveNoticeSettings);
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin", "notice-settings"], queryFn: () => load() });
  const [s, setS] = useState<NoticeSettings>(DEFAULT_NOTICE_SETTINGS);
  const [saved, setSaved] = useState<string>(JSON.stringify(DEFAULT_NOTICE_SETTINGS));
  const [saving, setSaving] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  useEffect(() => {
    if (data) {
      setS(data);
      setSaved(JSON.stringify(data));
    }
  }, [data]);
  const dirty = JSON.stringify(s) !== saved;

  // Statistiken läses först när en rad öppnas.
  const { data: overview } = useOverview(openId !== null);
  const stats = useMemo(() => {
    const m = new Map<string, Stats>();
    for (const e of overview?.events ?? []) {
      const r = m.get(e.notice_id) ?? {};
      r[e.event] = (r[e.event] ?? 0) + 1;
      m.set(e.notice_id, r);
    }
    return m;
  }, [overview]);

  const list = ACTIVE_NOTICE_CATALOG.filter((m) => m.allowedSites.includes(site));
  const hasCoupon = COUPON_NOTICE_SITES.includes(site);

  function setEnabled(id: ManagedNoticeId, on: boolean) {
    setS((prev) => ({ ...prev, [id]: setNoticeSiteEnabled(prev[id], site, on) }));
  }
  function patch(id: ManagedNoticeId, p: NoticeSiteOverride) {
    setS((prev) => ({ ...prev, [id]: patchNoticeSite(prev[id], site, p) }));
  }

  async function onSave() {
    setSaving(true);
    try {
      await save({ data: s });
      setSaved(JSON.stringify(s));
      toast.success("Inställningarna är sparade");
      qc.invalidateQueries({ queryKey: ["admin", "notice-settings"] });
      qc.invalidateQueries({ queryKey: ["notice-plan"] });
    } catch {
      toast.error("Kunde inte spara");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4 pb-24">
      <div>
        <h1 className="text-xl font-semibold">Popuper och notiser</h1>
        <p className="text-sm text-muted-foreground">Välj sajt. Det du ändrar gäller bara den sajten.</p>
      </div>

      <div role="group" aria-label="Sajt" className="grid grid-cols-3 gap-1 rounded-md border border-border bg-card p-1 sm:inline-grid sm:w-auto">
        {NOTICE_SITES.map((x) => {
          const on = x.id === site;
          const live = ACTIVE_NOTICE_CATALOG.filter((m) => m.allowedSites.includes(x.id) && noticeOnForSite(s[m.id], x.id)).length + (COUPON_NOTICE_SITES.includes(x.id) && noticeOnForSite(s.coupon, x.id) ? 1 : 0);
          return (
            <button
              key={x.id}
              type="button"
              aria-pressed={on}
              onClick={() => { setOpenId(null); void navigate({ to: ".", search: { sajt: x.id }, replace: true }); }}
              className={`min-w-0 rounded px-3 py-2 text-center text-sm font-medium ${on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <span className="block truncate">{x.label}</span>
              <span className={`block text-[11px] font-normal ${on ? "text-primary-foreground/80" : ""}`}>{live} på</span>
            </button>
          );
        })}
      </div>

      <section aria-label={`Notiser på ${siteLabel}`} className="overflow-hidden rounded-md border border-border bg-card">
        <ul className="divide-y divide-border">
          {list.map((m) => (
            <NoticeRow
              key={m.id}
              meta={m}
              site={site}
              on={noticeOnForSite(s[m.id], site)}
              cfg={noticeForSite(s, m.id, site) as SiteCfg}
              open={openId === m.id}
              onToggleOpen={() => setOpenId(openId === m.id ? null : m.id)}
              stats={stats.get(m.id) ?? {}}
              onEnabled={(v) => setEnabled(m.id, v)}
              onChange={(p) => patch(m.id, p)}
            />
          ))}
          {hasCoupon && (
            <li className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 px-3 py-3 sm:px-4">
              <Switch
                checked={noticeOnForSite(s.coupon, site)}
                onCheckedChange={(v) => setS((p) => ({ ...p, coupon: setNoticeSiteEnabled(p.coupon, site, v) }))}
                aria-label={`Visa rabattkod till besökare på ${siteLabel}`}
                className="mt-0.5"
              />
              <div className="min-w-0">
                <div className="text-sm font-semibold">Rabattkod till besökare</div>
                <p className="text-xs text-muted-foreground">
                  Visas på webben för besökare som inte är inloggade, efter tre sidor. Kod och period väljs under{" "}
                  <Link to="/admin/betalningar" className="font-medium text-foreground underline underline-offset-2">Ekonomi → Betalningar</Link>.
                </p>
              </div>
            </li>
          )}
        </ul>
      </section>

      <p className="text-xs text-muted-foreground">
        Högst en popup visas per inloggning. Gäller flera samtidigt visas den som står överst i listan.
        {site === "entreprenadkoll" && " Jobbpåminnelserna i telefonen ställer kunden in själv i appen under Abonnemang."}
      </p>

      {site !== "entreprenadkoll" && <PerProject site={site} />}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur no-print">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <span className="min-w-0 flex-1 text-xs text-muted-foreground">{dirty ? "Du har osparade ändringar." : "Allt är sparat."}</span>
          {dirty && (
            <button onClick={() => data && setS(data)} className="rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground">
              Ångra
            </button>
          )}
          <button onClick={onSave} disabled={saving || !dirty} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">
            {saving ? "Sparar…" : "Spara"}
          </button>
        </div>
      </div>
    </div>
  );
}

function statusOf(meta: NoticeMeta, cfg: NoticeCommon, site: NoticeSite) {
  const d = decideNotice(meta, cfg, site, EMPTY_HISTORY, new Date());
  if (d.show) return { tone: "on" as const, text: cfg.ends_on ? `Visas t.o.m. ${shortDate(cfg.ends_on)}` : "Visas" };
  if (d.until && cfg.starts_on && d.until === cfg.starts_on) return { tone: "soon" as const, text: `Från ${shortDate(cfg.starts_on)}` };
  return { tone: "off" as const, text: d.reason.startsWith("Avslutades") ? "Avslutad" : "Av" };
}

const TONE: Record<"on" | "soon" | "off", string> = {
  on: "bg-success/10 text-success",
  soon: "bg-warning/15 text-warning-foreground",
  off: "bg-muted text-muted-foreground",
};

function NumInput({ value, onChange, min = 0, label }: { value: number; onChange: (n: number) => void; min?: number; label: string }) {
  return (
    <input
      type="number"
      min={min}
      aria-label={label}
      value={value}
      onChange={(e) => onChange(Math.max(min, Number(e.target.value) || 0))}
      className="w-16 rounded-md border border-border bg-background px-2 py-1 text-sm tabular-nums"
    />
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string | undefined }) {
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="flex flex-wrap items-center gap-2 text-sm">{children}</div>
      {hint && <div className="text-[11px] text-muted-foreground">{hint}</div>}
    </div>
  );
}

function NoticeRow({
  meta, site, on, cfg, open, onToggleOpen, stats, onEnabled, onChange,
}: {
  meta: NoticeMeta;
  site: NoticeSite;
  on: boolean;
  cfg: SiteCfg;
  open: boolean;
  onToggleOpen: () => void;
  stats: Stats;
  onEnabled: (v: boolean) => void;
  onChange: (p: NoticeSiteOverride) => void;
}) {
  const today = stockholmDate(new Date());
  const st = statusOf(meta, cfg, site);
  const statItems: [string, number][] = [
    ["Visad", stats.shown ?? 0],
    ["Klick", stats.cta ?? 0],
    ["Senare", (stats.later ?? 0) + (stats.dismiss ?? 0)],
    ["Ej intresserad", stats.optout ?? 0],
  ];
  const panelId = `notis-${meta.id}`;

  return (
    <li className={on ? "" : "bg-muted/30"}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 px-3 py-3 sm:px-4">
        <Switch checked={on} onCheckedChange={onEnabled} aria-label={`Visa ${meta.label}`} className="mt-0.5" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={`text-sm font-semibold ${on ? "" : "text-muted-foreground"}`}>{meta.label}</span>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${TONE[st.tone]}`}>{st.text}</span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">{meta.audience}. {meta.trigger}</p>
          {on && (
            <div role="group" aria-label={`Var ${meta.label} visas`} className="mt-2 inline-flex rounded-md border border-border bg-background p-0.5 text-xs">
              {NOTICE_PLATFORMS.map((p) => {
                const active = cfg.platform === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={!!meta.platformFixed}
                    aria-pressed={active}
                    onClick={() => onChange({ platform: p.id })}
                    className={`rounded px-2.5 py-1 font-medium disabled:cursor-not-allowed ${active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground disabled:opacity-40"}`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          )}
          {on && usesBellInApp(meta.id, site) && cfg.platform !== "web" && (
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              I appen visas den i notisklockan i stället för {meta.id === "contact_reminder" ? "överst på sidan" : "som popup"}.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={`${open ? "Dölj" : "Visa"} inställningar för ${meta.label}`}
          className="-m-1 flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
        >
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>

      {open && (
        <div id={panelId} className="space-y-4 border-t border-border/60 bg-background px-3 py-3 sm:px-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Period" hint={!cfg.starts_on && !cfg.ends_on ? "Tillsvidare." : undefined}>
              <input type="date" value={cfg.starts_on ?? ""} onChange={(e) => onChange({ starts_on: e.target.value || null })} className="rounded-md border border-border bg-background px-2 py-1 text-xs" aria-label="Från" />
              <span className="text-xs text-muted-foreground">till</span>
              <input type="date" value={cfg.ends_on ?? ""} min={cfg.starts_on ?? undefined} onChange={(e) => onChange({ ends_on: e.target.value || null })} className="rounded-md border border-border bg-background px-2 py-1 text-xs" aria-label="Till" />
              <div className="flex w-full flex-wrap gap-1">
                {[7, 14].map((n) => (
                  <button key={n} type="button" onClick={() => onChange({ starts_on: today, ends_on: addDays(today, n) })} className="rounded border border-border px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground">
                    {n === 7 ? "1 vecka" : "2 veckor"} från idag
                  </button>
                ))}
                {(cfg.starts_on || cfg.ends_on) && (
                  <button type="button" onClick={() => onChange({ starts_on: null, ends_on: null })} className="rounded border border-border px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground">
                    Tillsvidare
                  </button>
                )}
              </div>
            </Field>

            {(meta.id === "review" || meta.id === "review_worker") && (
              <Field label="Tidigast" hint="Det som inträffar först gäller.">
                <span className="text-xs">efter</span>
                <NumInput label="Dagar" value={Number(cfg.min_days)} onChange={(n) => onChange({ min_days: n })} />
                <span className="text-xs">dagar eller</span>
                <NumInput label={meta.id === "review" ? "Inloggningar" : "Incheckningar"} value={Number(cfg.min_events)} onChange={(n) => onChange({ min_events: n })} />
                <span className="text-xs">{meta.id === "review" ? "inloggningar" : "incheckningar"}</span>
              </Field>
            )}
            {(meta.id === "compliance" || meta.id === "stale_checkin") && (
              <Field label="Tidigast">
                <NumInput label="Dagar efter betalning" value={Number(cfg.min_days_since_payment)} onChange={(n) => onChange({ min_days_since_payment: n })} />
                <span className="text-xs">dagar efter betalning</span>
              </Field>
            )}
            {meta.id === "stale_checkin" && (
              <Field label="Varna efter">
                <NumInput label="Timmar incheckad" value={Number(cfg.threshold_hours)} min={1} onChange={(n) => onChange({ threshold_hours: n })} />
                <span className="text-xs">timmar incheckad</span>
              </Field>
            )}

            {!meta.simple && meta.hasLater && (
              <Field label="Senare eller stängd" hint={meta.afterCta === "later" ? "Gäller även efter klick på knappen, om problemet finns kvar." : "Efter klick på knappen visas den inte igen."}>
                <span className="text-xs">Visa igen efter</span>
                <NumInput label="Dagar tills den visas igen" value={cfg.later_days} onChange={(n) => onChange({ later_days: n })} />
                <span className="text-xs">dagar</span>
              </Field>
            )}
            {!meta.simple && meta.hasOptout && (
              <Field label="Ej intresserad">
                <div role="group" aria-label="Efter Ej intresserad" className="inline-flex rounded-md border border-border bg-background p-0.5 text-xs">
                  {([["never", "Aldrig igen"], ["days", "Igen efter"]] as const).map(([v, l]) => {
                    const active = (cfg.optout_days === 0) === (v === "never");
                    return (
                      <button key={v} type="button" aria-pressed={active} onClick={() => onChange({ optout_days: v === "never" ? 0 : Math.max(1, cfg.optout_days || 90) })} className={`rounded px-2.5 py-1 font-medium ${active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                        {l}
                      </button>
                    );
                  })}
                </div>
                {cfg.optout_days > 0 && (
                  <>
                    <NumInput label="Dagar efter Ej intresserad" value={cfg.optout_days} min={1} onChange={(n) => onChange({ optout_days: n })} />
                    <span className="text-xs">dagar</span>
                  </>
                )}
              </Field>
            )}
            {!meta.simple && (
              <Field label="Max antal visningar" hint="0 = ingen gräns.">
                <NumInput label="Max antal visningar per person" value={cfg.max_shows} onChange={(n) => onChange({ max_shows: n })} />
                <span className="text-xs">gånger per person</span>
              </Field>
            )}
          </div>

          {meta.simple && <p className="text-xs text-muted-foreground">Stängs den med krysset förblir den stängd i den enheten.</p>}
          {meta.platformFixed && <p className="text-xs text-muted-foreground">Finns bara i den sparade webbappen, därför går platsen inte att ändra.</p>}

          <div className="grid gap-4 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
            <div>
              <div className="mb-1.5 text-xs font-medium text-muted-foreground">Så ser den ut (exempel)</div>
              <NoticePreview id={meta.id} site={site} hours={Number(cfg.threshold_hours) || 16} />
            </div>
            {meta.perAccount && (
              <div>
                <div className="mb-1.5 text-xs font-medium text-muted-foreground">Senaste 12 månaderna, alla sajter</div>
                <dl className="grid grid-cols-4 gap-2 text-[11px] text-muted-foreground">
                  {statItems.map(([l, n]) => (
                    <div key={l}>
                      <dd className="text-sm font-semibold tabular-nums text-foreground">{n}</dd>
                      <dt>{l}</dt>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

/** Exempel med påhittade uppgifter; texterna är desamma som kunden möter. Knapparna gör ingenting här. */
function NoticePreview({ id, site, hours }: { id: ManagedNoticeId; site: NoticeSite; hours: number }) {
  const bygg = site === "byggliggaren";
  if (id === "store_notice") {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-xs">
        <div className="min-w-0 leading-relaxed">
          <p>Byggliggaren finns även som app. Samma konto och projekt.</p>
          <p className="flex flex-wrap gap-x-4 underline underline-offset-4"><span>Hämta i App Store</span><span>Hämta på Google Play</span></p>
        </div>
        <X className="h-4 w-4 text-muted-foreground" aria-hidden />
      </div>
    );
  }
  if (id === "contact_reminder") {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 rounded-md border border-border bg-muted px-3 py-2.5 text-sm">
        {site === "entreprenadkoll" ? (
          <p className="min-w-0"><strong>Din e-postadress är dold av Apple.</strong> Lägg till firmans e-post under Företagsuppgifter, så syns den på dina offerter.</p>
        ) : (
          <>
            <p className="min-w-0"><span className="font-medium text-primary underline underline-offset-2">Lägg till en e-postadress</span> så att vi kan kontakta dig.</p>
            <X className="h-4 w-4 text-muted-foreground" aria-hidden />
          </>
        )}
      </div>
    );
  }
  const place = bygg ? "Kv. Exemplet" : "Restaurang Exemplet";
  const view = id === "compliance"
    ? { icon: <ShieldAlert className="h-4 w-4" />, title: "Uppgifter saknas", body: <>I <strong>{place}</strong> saknas organisationsnummer och personnummer på 2 {bygg ? "arbetare" : "medarbetare"}. Dessa uppgifter är viktiga vid en eventuell kontroll från Skatteverket – de ska kunna visas direkt {bygg ? "på arbetsplatsen" : "i verksamheten"}.</>, cta: "Komplettera uppgifter", optout: "Skicka inte information likt detta till mig igen" }
    : id === "stale_checkin"
      ? { icon: <Clock className="h-4 w-4" />, title: "Personer kvar incheckade", body: <>I <strong>{place}</strong> har 2 personer varit incheckade i över {hours + 2} timmar utan att checka ut. Slå gärna på automatisk utcheckning under Inställningar så sker utcheckningen automatiskt varje kväll.</>, cta: "Slå på automatisk utcheckning", optout: "Skicka inte information likt detta till mig igen" }
      : id === "review_worker"
        ? { icon: <Star className="h-4 w-4" />, title: "Nöjd med Byggliggaren?", body: <>Ge oss gärna en recension på Google – det tar 30 sekunder.</>, cta: "Ge oss en recension", optout: "Ej intresserad" }
        : { icon: <Star className="h-4 w-4" />, title: bygg ? "Nöjd med Byggliggaren?" : "Nöjd med restaurangboken.se?", body: <>Ge oss gärna en recension på Google – det tar 30 sekunder och hjälper oss mycket.</>, cta: "Ge oss en recension", optout: "Ej intresserad" };
  return (
    <div className="relative rounded-xl border border-border bg-card p-4" aria-label="Exempel på popupen">
      <X className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" aria-hidden />
      <div className="flex items-start gap-3 pr-6">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-accent/15 text-brand-accent">{view.icon}</span>
        <div>
          <div className="text-sm font-semibold">{view.title}</div>
          <p className="mt-1 text-xs leading-snug text-muted-foreground">{view.body}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span className="inline-flex flex-1 items-center justify-center rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground">{view.cta}</span>
        <span className="px-3 py-2 text-xs text-muted-foreground">Senare</span>
      </div>
      <span className="mt-2 block text-[11px] text-muted-foreground underline underline-offset-2">{view.optout}</span>
    </div>
  );
}

function useOverview(enabled = true) {
  const fn = useServerFn(adminNoticeOverview);
  return useQuery({ queryKey: ["admin", "notice-overview"], queryFn: () => fn(), staleTime: 60_000, enabled });
}

function PerProject({ site }: { site: NoticeSite }) {
  const [expanded, setExpanded] = useState(false);
  const { data, isLoading } = useOverview(expanded);
  const [open, setOpen] = useState<string | null>(null);
  const [filter, setFilter] = useState("");

  const rows = useMemo(() => {
    if (!data) return [];
    const byOwner = new Map<string, typeof data.events>();
    const byProject = new Map<string, typeof data.events>();
    for (const e of data.events) {
      if (e.project_id) {
        const l = byProject.get(e.project_id) ?? [];
        l.push(e);
        byProject.set(e.project_id, l);
      } else {
        const l = byOwner.get(e.user_id) ?? [];
        l.push(e);
        byOwner.set(e.user_id, l);
      }
    }
    return data.projects
      .filter((p) => p.site === site)
      .map((p) => {
        const evs = [...(byProject.get(p.id) ?? []), ...(p.owner_id ? byOwner.get(p.owner_id) ?? [] : [])]
          .sort((a, b) => b.ts.localeCompare(a.ts));
        const summary = new Map<string, { shown: number; last: string; response: string | null }>();
        for (const e of [...evs].reverse()) {
          const cur = summary.get(e.notice_id) ?? { shown: 0, last: e.ts, response: null };
          if (e.event === "shown") cur.shown++;
          else cur.response = e.event;
          cur.last = e.ts;
          summary.set(e.notice_id, cur);
        }
        return { ...p, evs, summary };
      })
      .filter((p) => p.evs.length > 0)
      .filter((p) => !filter || `${p.name} ${p.owner_email ?? ""}`.toLowerCase().includes(filter.toLowerCase()));
  }, [data, filter, site]);

  return (
    <div className="rounded-md border border-border bg-card overflow-hidden">
      <button type="button" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-2.5 text-left">
        <span className="min-w-0">
          <span className="block text-sm font-medium">Visade notiser per projekt</span>
          <span className="block text-xs text-muted-foreground">Vilka kunder som fått vilken notis och vad de svarade.</span>
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>
      {expanded && (
        <div className="border-t border-border px-4 py-2.5">
          <input
            placeholder="Sök projekt eller e-post"
            aria-label="Sök projekt eller e-post"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm sm:w-72"
          />
        </div>
      )}
      {!expanded ? null : isLoading ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">Laddar…</p>
      ) : rows.length === 0 ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">Inga notiser har visats på den här sajten ännu.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-surface text-xs text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-2 font-medium">Projekt</th>
                <th className="text-left px-2 py-2 font-medium">Notis</th>
                <th className="text-left px-2 py-2 font-medium">Visad</th>
                <th className="text-left px-2 py-2 font-medium">Senast</th>
                <th className="text-left px-4 py-2 font-medium">Respons</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <Fragment key={p.id}>
                  {[...p.summary.entries()].map(([nid, sm], i) => (
                    <tr key={nid} className="border-b border-border/50 cursor-pointer hover:bg-surface" onClick={() => setOpen(open === p.id ? null : p.id)}>
                      <td className="px-4 py-2">
                        {i === 0 && (
                          <>
                            <div className="truncate max-w-[220px]">{p.name}</div>
                            <div className="text-xs text-muted-foreground truncate max-w-[220px]">{p.owner_email ?? "–"}</div>
                          </>
                        )}
                      </td>
                      <td className="px-2 py-2 text-xs">{NOTICE_LABELS[nid] ?? nid}</td>
                      <td className="px-2 py-2 text-xs tabular-nums">{sm.shown} ggr</td>
                      <td className="px-2 py-2 text-xs text-muted-foreground whitespace-nowrap">{fmt(sm.last)}</td>
                      <td className="px-4 py-2 text-xs">{sm.response ? EVENT_LABELS[sm.response] ?? sm.response : <span className="text-muted-foreground italic">Ingen respons</span>}</td>
                    </tr>
                  ))}
                  {open === p.id && (
                    <tr className="border-b border-border/50 bg-surface/50">
                      <td colSpan={5} className="px-4 py-3 text-xs">
                        <ul className="space-y-1">
                          {p.evs.map((e, i) => (
                            <li key={i}>
                              <span className="text-muted-foreground tabular-nums">{fmt(e.ts)}</span> · {NOTICE_LABELS[e.notice_id] ?? e.notice_id} · {EVENT_LABELS[e.event] ?? e.event}
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
