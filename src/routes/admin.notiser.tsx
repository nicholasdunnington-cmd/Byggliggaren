import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Fragment, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import {
  adminNoticeOverview,
  getNoticeSettingsAdmin,
  saveNoticeSettings,
} from "@/lib/notices.functions";
import {
  DEFAULT_NOTICE_SETTINGS,
  EVENT_LABELS,
  ACTIVE_NOTICE_CATALOG as NOTICE_CATALOG,
  NOTICE_CATALOG as FULL_NOTICE_CATALOG,
  NOTICE_LABELS,
  NOTICE_PLATFORMS,
  NOTICE_SITES,
  type ManagedNoticeId,
  type NoticeCommon,
  type NoticeMeta,
  type NoticeSettings,
  type NoticeSite,
} from "@/lib/notice-settings";
import { decideNotice, EMPTY_HISTORY, stockholmDate } from "@/lib/notice-rules";
import { Switch } from "@/components/ui/switch";
import { UeCheckCard } from "@/components/UeCheckNotice";

export const Route = createFileRoute("/admin/notiser")({
  head: () => ({
    meta: [
      { title: "Popuper och notiser – Admin" },
      { name: "description", content: "Styr popuper och notiser för Byggliggaren, Restaurangboken och Entreprenadkoll, på webb och i app." },
      { property: "og:title", content: "Popuper och notiser – Admin" },
      { property: "og:description", content: "Styr popuper per sajt, webb eller app, period och kundsvar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NoticesAdmin,
});
const CANCEL_LABELS: Record<string, string> = {
  project_completed: "Projektet är färdigställt",
  not_needed: "Behöver inte personalliggare just nu",
  service_issues: "Problem med tjänsten",
  too_expensive: "För dyrt",
  missing_feature: "Saknar en viktig funktion",
  switched_provider: "Byter till en annan leverantör",
  other: "Annan orsak",
};

function fmt(iso: string | null) {
  if (!iso) return "–";
  return new Date(iso).toLocaleString("sv-SE", {
    year: "2-digit", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}

function NoticesAdmin() {
  return (
    <div className="space-y-6 pb-24">
      <div>
        <h1 className="text-xl font-semibold">Popuper och notiser</h1>
        <p className="text-sm text-muted-foreground">
          Se vad kunderna möter på varje sajt, på webben och i appen, och styr när popuperna visas och vad som händer när kunden svarar.
        </p>
      </div>
      <p className="rounded-md border border-border bg-card p-3 text-sm text-muted-foreground">Entreprenadkolls jobbpåminnelser i telefonen ställer kunden in själv i appen under Abonnemang. De styrs inte härifrån.</p>
      <NoticeControl />
      <PerProject />
      <CancelReasons />
    </div>
  );
}

const DAY = 86_400_000;
const SHORT_SITE: Record<NoticeSite, string> = { byggliggaren: "B", personalloggen: "R", entreprenadkoll: "E", pizza: "P" };
const PLATFORM_LABEL: Record<NoticeCommon["platform"], string> = { both: "Webb + app", web: "Webb", app: "App" };
const RETIRED_LABELS = FULL_NOTICE_CATALOG.filter((m) => m.retired).map((m) => m.label);

function addDays(iso: string, n: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  return new Date(d.getTime() + n * DAY).toISOString().slice(0, 10);
}
function shortDate(iso: string) {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("sv-SE", { day: "numeric", month: "short" });
}

type Stats = Record<string, number>;

function NoticeControl() {
  const load = useServerFn(getNoticeSettingsAdmin);
  const save = useServerFn(saveNoticeSettings);
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin", "notice-settings"], queryFn: () => load() });
  const { data: overview } = useOverview();
  const [s, setS] = useState<NoticeSettings>(DEFAULT_NOTICE_SETTINGS);
  const [saved, setSaved] = useState<string>(JSON.stringify(DEFAULT_NOTICE_SETTINGS));
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (data) {
      setS(data);
      setSaved(JSON.stringify(data));
    }
  }, [data]);
  const dirty = JSON.stringify(s) !== saved;

  const stats = useMemo(() => {
    const m = new Map<string, Stats>();
    for (const e of overview?.events ?? []) {
      const r = m.get(e.notice_id) ?? {};
      r[e.event] = (r[e.event] ?? 0) + 1;
      m.set(e.notice_id, r);
    }
    return m;
  }, [overview]);

  function patch(id: ManagedNoticeId, p: Record<string, unknown>) {
    setS((prev) => ({ ...prev, [id]: { ...prev[id], ...p } }));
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

  const groups = ["Inloggade kunder", "Arbetare vid incheckning", "Alla i mobilen"] as const;

  return (
    <>
      <SiteBoard s={s} />
      <Timeline s={s} />
      {groups.map((g) => (
        <section key={g} className="space-y-3">
          <h2 className="text-sm font-semibold">{g}</h2>
          {NOTICE_CATALOG.filter((m) => m.audience === g).map((m) => (
            <NoticeCard
              key={m.id}
              meta={m}
              priority={NOTICE_CATALOG.filter((x) => x.audience === "Inloggade kunder").indexOf(m) + 1}
              cfg={s[m.id] as NoticeCommon & Record<string, unknown>}
              stats={stats.get(m.id) ?? {}}
              onChange={(p) => patch(m.id, p)}
            />
          ))}
        </section>
      ))}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Besökare som inte är inloggade</h2>
        <div className="flex items-center gap-3 rounded-md border border-border bg-card px-4 py-3 text-sm">
          <Switch checked={s.coupon.enabled} onCheckedChange={(v) => setS((p) => ({ ...p, coupon: { enabled: v } }))} />
          <div>
            <div className="font-medium">{NOTICE_LABELS.coupon}</div>
            <div className="text-xs text-muted-foreground">Vilken sajt varje kampanj visas på väljs per kupong under Ekonomi → Betalningar.</div>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Borttagna eftersom de är utgångna och inte längre visas: {RETIRED_LABELS.join(", ")}.</p>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur no-print">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <span className="text-xs text-muted-foreground">
            {dirty ? "Du har osparade ändringar. Översikten ovan visar redan hur det blir." : "Allt är sparat. Max en popup visas per inloggning."}
          </span>
          {dirty && (
            <button onClick={() => data && setS(data)} className="ml-auto rounded-md px-3 py-2 text-sm text-muted-foreground hover:text-foreground">
              Ångra
            </button>
          )}
          <button
            onClick={onSave}
            disabled={saving || !dirty}
            className={`${dirty ? "" : "ml-auto "}rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50`}
          >
            {saving ? "Sparar…" : "Spara"}
          </button>
        </div>
      </div>
    </>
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

/** "Just nu": vad en kund som uppfyller villkoren kan få se på respektive sajt i dag, i prioritetsordning. */
function SiteBoard({ s }: { s: NoticeSettings }) {
  return (
    <div className="rounded-md border border-border bg-card">
      <div className="border-b border-border px-4 py-2.5">
        <div className="text-sm font-medium">Just nu på sajterna</div>
        <div className="text-xs text-muted-foreground">
          I prioritetsordning. Gäller flera samtidigt visas bara den översta vid inloggningen, resten väntar till nästa gång.
        </div>
      </div>
      <div className="grid gap-px bg-border sm:grid-cols-3">
        {NOTICE_SITES.filter((site) => site.id !== "pizza").map((site) => {
          const list = NOTICE_CATALOG.filter((m) => m.allowedSites.includes(site.id));
          const live = list.filter((m) => statusOf(m, s[m.id], site.id).tone === "on").length;
          return (
            <div key={site.id} className="bg-card px-4 py-3">
              <div className="flex items-baseline justify-between">
                <div className="text-sm font-semibold">{site.label}</div>
                <div className="text-xs text-muted-foreground">{live} aktiva</div>
              </div>
              <ol className="mt-2 space-y-1.5">
                {list.map((m) => {
                  const st = statusOf(m, s[m.id], site.id);
                  return (
                    <li key={m.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className={st.tone === "off" ? "text-muted-foreground line-through decoration-muted-foreground/40" : ""}>{m.label}{st.tone !== "off" && <span className="ml-1 text-muted-foreground">· {PLATFORM_LABEL[s[m.id].platform]}</span>}</span>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${TONE[st.tone]}`}>{st.text}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Kommande fyra veckor: när popuperna är igång och på vilka sajter. */
function Timeline({ s }: { s: NoticeSettings }) {
  const today = stockholmDate(new Date());
  const days = Array.from({ length: 28 }, (_, i) => addDays(today, i));
  const last = days[days.length - 1]!;
  const rows = NOTICE_CATALOG.filter((m) => s[m.id].enabled && NOTICE_SITES.some((x) => s[m.id].sites[x.id]));
  return (
    <div className="rounded-md border border-border bg-card">
      <div className="border-b border-border px-4 py-2.5">
        <div className="text-sm font-medium">Kommande fyra veckor</div>
        <div className="text-xs text-muted-foreground">B = Byggliggaren, R = Restaurangboken, E = Entreprenadkoll. Utan slutdatum löper popupen tillsvidare.</div>
      </div>
      <div className="overflow-x-auto px-4 py-3">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-[200px_1fr] gap-2 text-[10px] text-muted-foreground">
            <div />
            <div className="grid" style={{ gridTemplateColumns: "repeat(28, minmax(0, 1fr))" }}>
              {days.map((d, i) => (
                <div key={d} className={`text-center ${i === 0 ? "font-semibold text-foreground" : ""}`}>
                  {i === 0 ? "Idag" : i % 7 === 0 ? shortDate(d) : ""}
                </div>
              ))}
            </div>
          </div>
          {rows.length === 0 && <p className="py-2 text-xs text-muted-foreground">Inga popuper är påslagna.</p>}
          {rows.map((m) => {
            const cfg = s[m.id];
            const from = cfg.starts_on && cfg.starts_on > today ? cfg.starts_on : today;
            const to = cfg.ends_on && cfg.ends_on < last ? cfg.ends_on : last;
            const startIdx = days.indexOf(from);
            const endIdx = days.indexOf(to);
            const visible = startIdx >= 0 && endIdx >= startIdx && (!cfg.ends_on || cfg.ends_on >= today);
            const siteTag = NOTICE_SITES.filter((x) => x.id !== "pizza" && cfg.sites[x.id]).map((x) => SHORT_SITE[x.id]).join(" ");
            return (
              <div key={m.id} className="mt-1.5 grid grid-cols-[200px_1fr] items-center gap-2">
                <div className="truncate text-xs">{m.label}</div>
                <div className="relative grid h-5 rounded bg-surface" style={{ gridTemplateColumns: "repeat(28, minmax(0, 1fr))" }}>
                  {visible && (
                    <div
                      className={`flex items-center rounded px-1.5 text-[10px] font-semibold ${m.kind === "Nyhet" ? "bg-brand-accent text-brand-accent-foreground" : "bg-primary/80 text-primary-foreground"}`}
                      style={{ gridColumn: `${startIdx + 1} / ${endIdx + 2}` }}
                    >
                      <span className="truncate">{siteTag}{cfg.ends_on && cfg.ends_on <= last ? ` · t.o.m. ${shortDate(cfg.ends_on)}` : ""}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function NumInput({ value, onChange, min = 0, className = "w-16" }: { value: number; onChange: (n: number) => void; min?: number; className?: string }) {
  return (
    <input
      type="number"
      min={min}
      value={value}
      onChange={(e) => onChange(Math.max(min, Number(e.target.value) || 0))}
      className={`${className} rounded-md border border-border bg-background px-2 py-1 text-sm tabular-nums`}
    />
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="flex flex-wrap items-center gap-2 text-sm">{children}</div>
      {hint && <div className="text-[11px] text-muted-foreground">{hint}</div>}
    </div>
  );
}

function NoticeCard({
  meta,
  priority,
  cfg,
  stats,
  onChange,
}: {
  meta: NoticeMeta;
  priority: number;
  cfg: NoticeCommon & Record<string, unknown>;
  stats: Stats;
  onChange: (p: Record<string, unknown>) => void;
}) {
  const [preview, setPreview] = useState(false);
  const today = stockholmDate(new Date());
  const shown = stats.shown ?? 0;
  const statItems: [string, number][] = [
    ["Visad", shown],
    ["Klick", stats.cta ?? 0],
    ["Påminn senare", (stats.later ?? 0) + (stats.dismiss ?? 0)],
    ["Ej intresserad", stats.optout ?? 0],
  ];

  return (
    <div className={`rounded-md border bg-card ${cfg.enabled ? "border-border" : "border-dashed border-border opacity-80"}`}>
      <div className="flex flex-wrap items-start gap-3 px-4 py-3">
        <Switch checked={cfg.enabled} onCheckedChange={(v) => onChange({ enabled: v })} aria-label={`Visa ${meta.label}`} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">{meta.label}</span>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${meta.kind === "Nyhet" ? "bg-brand-accent/15 text-brand-accent" : meta.kind === "Åtgärd" ? "bg-warning/15 text-warning-foreground" : "bg-muted text-muted-foreground"}`}>{meta.kind}</span>
            {meta.audience === "Inloggade kunder" && <span className="text-[11px] text-muted-foreground">Prioritet {priority}</span>}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">{meta.trigger}</p>
          <p className="text-xs text-muted-foreground">Knappar: {meta.buttons}</p>
        </div>
        <div className="flex gap-3 text-right">
          {statItems.map(([l, n]) => (
            <div key={l} className="text-[11px] text-muted-foreground">
              <div className="text-sm font-semibold tabular-nums text-foreground">{n}</div>
              {l}
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4 border-t border-border/60 px-4 py-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Sajter" hint={meta.allowedSites.length < NOTICE_SITES.length ? `Innehållet gäller bara ${NOTICE_SITES.filter((x) => meta.allowedSites.includes(x.id)).map((x) => x.label).join(" och ")}.` : undefined}>
          {NOTICE_SITES.filter((site) => site.id !== "pizza").map((site) => {
            const allowed = meta.allowedSites.includes(site.id);
            const on = cfg.sites[site.id];
            return (
              <button
                key={site.id}
                type="button"
                disabled={!allowed}
                onClick={() => onChange({ sites: { ...cfg.sites, [site.id]: !on } })}
                aria-pressed={on}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:text-foreground"}`}
              >
                {site.label}
              </button>
            );
          })}
        </Field>

        <Field label="Visas på" hint={meta.platformFixed ? "Finns bara i den sparade webbappen." : "Webb gäller webbläsaren, App gäller butiksappen."}>
          {NOTICE_PLATFORMS.map((p) => {
            const on = cfg.platform === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={!!meta.platformFixed}
                onClick={() => onChange({ platform: p.id })}
                aria-pressed={on}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground hover:text-foreground"}`}
              >
                {p.label}
              </button>
            );
          })}
        </Field>

        <Field label="Period" hint={!cfg.starts_on && !cfg.ends_on ? "Tillsvidare." : undefined}>
          <input type="date" value={cfg.starts_on ?? ""} onChange={(e) => onChange({ starts_on: e.target.value || null })} className="rounded-md border border-border bg-background px-2 py-1 text-xs" aria-label="Från" />
          <span className="text-xs text-muted-foreground">till</span>
          <input type="date" value={cfg.ends_on ?? ""} min={cfg.starts_on ?? undefined} onChange={(e) => onChange({ ends_on: e.target.value || null })} className="rounded-md border border-border bg-background px-2 py-1 text-xs" aria-label="Till" />
          <div className="flex w-full gap-1">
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

        {!meta.simple && (<>
        <Field
          label={meta.hasLater ? "Påminn mig senare / stängd" : "Efter klick"}
          hint={meta.hasLater ? (meta.afterCta === "later" ? "Gäller även efter klick på knappen, om problemet finns kvar." : "Efter klick på knappen visas den inte igen.") : "Visas inte igen efter klick."}
        >
          {meta.hasLater ? (
            <>
              <span className="text-xs">Visa igen efter</span>
              <NumInput value={cfg.later_days} onChange={(n) => onChange({ later_days: n })} />
              <span className="text-xs">dagar</span>
            </>
          ) : (
            <span className="text-xs text-muted-foreground">Klart</span>
          )}
        </Field>

        <Field label="Ej intresserad" hint={meta.hasOptout ? undefined : "Popupen har ingen sådan knapp."}>
          {meta.hasOptout ? (
            <>
              <select
                value={cfg.optout_days === 0 ? "never" : "days"}
                onChange={(e) => onChange({ optout_days: e.target.value === "never" ? 0 : Math.max(1, cfg.optout_days || 90) })}
                className="rounded-md border border-border bg-background px-2 py-1 text-xs"
              >
                <option value="never">Visa aldrig igen</option>
                <option value="days">Visa igen efter …</option>
              </select>
              {cfg.optout_days > 0 && (
                <>
                  <NumInput value={cfg.optout_days} min={1} onChange={(n) => onChange({ optout_days: n })} />
                  <span className="text-xs">dagar</span>
                </>
              )}
            </>
          ) : (
            <span className="text-xs text-muted-foreground">–</span>
          )}
        </Field>

        <Field label="Max antal visningar" hint="0 = ingen gräns. Max en gång per inloggning.">
          <NumInput value={cfg.max_shows} onChange={(n) => onChange({ max_shows: n })} />
          <span className="text-xs">gånger per person</span>
        </Field>

        </>)}

        {(meta.id === "review" || meta.id === "review_worker") && (
          <Field label="Tidigast" hint="Det som inträffar först gäller.">
            <span className="text-xs">efter</span>
            <NumInput value={Number(cfg.min_days)} onChange={(n) => onChange({ min_days: n })} />
            <span className="text-xs">dagar eller</span>
            <NumInput value={Number(cfg.min_events)} onChange={(n) => onChange({ min_events: n })} />
            <span className="text-xs">{meta.id === "review" ? "inloggningar" : "incheckningar"}</span>
          </Field>
        )}
        {(meta.id === "compliance" || meta.id === "stale_checkin") && (
          <Field label="Tidigast">
            <NumInput value={Number(cfg.min_days_since_payment)} onChange={(n) => onChange({ min_days_since_payment: n })} />
            <span className="text-xs">dagar efter betalning</span>
          </Field>
        )}
        {meta.id === "stale_checkin" && (
          <Field label="Varna efter">
            <NumInput value={Number(cfg.threshold_hours)} min={1} onChange={(n) => onChange({ threshold_hours: n })} />
            <span className="text-xs">timmar incheckad</span>
          </Field>
        )}
      </div>

      {(!meta.perAccount || meta.id === "ue_check") && (
        <div className="flex flex-wrap items-center gap-3 border-t border-border/60 px-4 py-2 text-[11px] text-muted-foreground">
          {!meta.perAccount && <span>{meta.simple ? "Stängs den med krysset förblir den stängd i den enheten." : "Svaren sparas i telefonen, eftersom personen inte är inloggad."}</span>}
          {meta.id === "ue_check" && (
            <button type="button" onClick={() => setPreview((v) => !v)} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
              {preview ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {preview ? "Dölj förhandsvisning" : "Förhandsgranska"}
            </button>
          )}
        </div>
      )}
      {preview && meta.id === "ue_check" && (
        <div className="border-t border-border/60 bg-surface px-4 py-4">
          <div className="max-w-[380px]">
            <UeCheckCard />
          </div>
        </div>
      )}
    </div>
  );
}

function useOverview() {
  const fn = useServerFn(adminNoticeOverview);
  return useQuery({ queryKey: ["admin", "notice-overview"], queryFn: () => fn(), staleTime: 60_000 });
}

function PerProject() {
  const { data, isLoading } = useOverview();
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
  }, [data, filter]);

  const totals = useMemo(() => {
    const m = new Map<string, Record<string, number>>();
    for (const e of data?.events ?? []) {
      const r = m.get(e.notice_id) ?? {};
      r[e.event] = (r[e.event] ?? 0) + 1;
      m.set(e.notice_id, r);
    }
    return [...m.entries()];
  }, [data]);

  return (
    <div className="rounded-md border border-border bg-card overflow-hidden">
      <div className="flex flex-col gap-2 border-b border-border px-4 py-2.5 sm:flex-row sm:items-center">
        <div>
          <div className="text-sm font-medium">Utskickade notiser per projekt</div>
          <div className="text-xs text-muted-foreground">Loggas från och med nu. Notiser utan projekt (recension, pris) visas på ägarens projekt.</div>
        </div>
        <input
          placeholder="Sök projekt eller e-post"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-md border border-border bg-background px-2 py-1 text-sm sm:ml-auto"
        />
      </div>
      {totals.length > 0 && (
        <div className="grid gap-3 border-b border-border px-4 py-3 sm:grid-cols-3">
          {totals.map(([id, r]) => (
            <div key={id} className="text-xs">
              <div className="font-medium text-sm">{NOTICE_LABELS[id] ?? id}</div>
              {Object.entries(r).map(([ev, n]) => (
                <div key={ev} className="flex justify-between text-muted-foreground">
                  <span>{EVENT_LABELS[ev] ?? ev}</span><span className="tabular-nums">{n}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
      {isLoading ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">Laddar…</p>
      ) : rows.length === 0 ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">Inga notiser har visats ännu.</p>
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

function CancelReasons() {
  const { data, isLoading } = useOverview();
  const list = data?.cancellations ?? [];
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of list) m.set(c.reason, (m.get(c.reason) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [list]);
  const total = list.length;

  return (
    <div className="rounded-md border border-border bg-card overflow-hidden">
      <div className="border-b border-border px-4 py-2.5">
        <div className="text-sm font-medium">Varför kunder valt att lämna</div>
        <div className="text-xs text-muted-foreground">Skäl som angetts vid uppsägning av projekt.</div>
      </div>
      {isLoading ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">Laddar…</p>
      ) : total === 0 ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">Inga uppsägningar med angivet skäl.</p>
      ) : (
        <>
          <div className="space-y-2 border-b border-border px-4 py-3">
            {counts.map(([r, n]) => (
              <div key={r} className="text-sm">
                <div className="flex justify-between">
                  <span>{CANCEL_LABELS[r] ?? r}</span>
                  <span className="tabular-nums text-muted-foreground text-xs">{n} ({Math.round((n / total) * 100)} %)</span>
                </div>
                <div className="mt-1 h-1.5 rounded bg-surface">
                  <div className="h-1.5 rounded bg-primary" style={{ width: `${(n / total) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
          <table className="w-full text-sm">
            <thead className="bg-surface text-xs text-muted-foreground">
              <tr>
                <th className="text-left px-4 py-2 font-medium">Projekt</th>
                <th className="text-left px-2 py-2 font-medium">Datum</th>
                <th className="text-left px-2 py-2 font-medium">Skäl</th>
                <th className="text-left px-4 py-2 font-medium">Kommentar</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.project_id} className="border-b border-border/50 align-top">
                  <td className="px-4 py-2">
                    <div className="truncate max-w-[200px]">{c.project_name}</div>
                    <div className="text-xs text-muted-foreground truncate max-w-[200px]">{c.owner_email ?? "–"}</div>
                  </td>
                  <td className="px-2 py-2 text-xs text-muted-foreground whitespace-nowrap">{fmt(c.at)}</td>
                  <td className="px-2 py-2 text-xs">{CANCEL_LABELS[c.reason] ?? c.reason}</td>
                  <td className="px-4 py-2 text-xs text-muted-foreground">{c.note ?? "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
