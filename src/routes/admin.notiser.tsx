import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Fragment, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  adminNoticeOverview,
  getNoticeSettingsAdmin,
  saveNoticeSettings,
} from "@/lib/notices.functions";
import {
  DEFAULT_NOTICE_SETTINGS,
  EVENT_LABELS,
  NOTICE_LABELS,
  type NoticeSettings,
} from "@/lib/notice-settings";

export const Route = createFileRoute("/admin/notiser")({
  head: () => ({ meta: [{ title: "Notiser – Admin" }, { name: "robots", content: "noindex" }] }),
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
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Notiser till kunder</h1>
        <p className="text-sm text-muted-foreground">
          Styr när popup-meddelanden tidigast visas, se vem som fått vilken och hur de svarade.
        </p>
      </div>
      <SettingsCard />
      <PerProject />
      <CancelReasons />
    </div>
  );
}

function NumField({ label, value, onChange, suffix }: { label: string; value: number; onChange: (n: number) => void; suffix: string }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-20 rounded-md border border-border bg-background px-2 py-1 text-sm"
      />
      <span className="text-muted-foreground text-xs">{suffix}</span>
    </label>
  );
}

function SettingsCard() {
  const load = useServerFn(getNoticeSettingsAdmin);
  const save = useServerFn(saveNoticeSettings);
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin", "notice-settings"], queryFn: () => load() });
  const [s, setS] = useState<NoticeSettings>(DEFAULT_NOTICE_SETTINGS);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (data) setS(data); }, [data]);

  function set<K extends keyof NoticeSettings>(k: K, patch: Partial<NoticeSettings[K]>) {
    setS((prev) => ({ ...prev, [k]: { ...prev[k], ...patch } }));
  }

  async function onSave() {
    setSaving(true);
    try {
      await save({ data: s });
      toast.success("Inställningarna är sparade");
      qc.invalidateQueries({ queryKey: ["admin", "notice-settings"] });
    } catch {
      toast.error("Kunde inte spara");
    } finally {
      setSaving(false);
    }
  }

  const Row = ({ id, children }: { id: keyof NoticeSettings; children?: React.ReactNode }) => (
    <div className="flex flex-col gap-2 border-b border-border/50 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
      <label className="flex min-w-[280px] items-center gap-2 text-sm font-medium">
        <input type="checkbox" checked={s[id].enabled} onChange={(e) => set(id, { enabled: e.target.checked } as any)} />
        {NOTICE_LABELS[id]}
      </label>
      <div className="flex flex-wrap gap-4">{children}</div>
    </div>
  );

  return (
    <div className="rounded-md border border-border bg-card">
      <div className="border-b border-border px-4 py-2.5">
        <div className="text-sm font-medium">När ska notiserna tidigast visas?</div>
        <div className="text-xs text-muted-foreground">Max en notis visas per inloggning. Avbockad notis visas inte för någon.</div>
      </div>
      <Row id="review">
        <NumField label="Tidigast efter" value={s.review.min_days} onChange={(n) => set("review", { min_days: n })} suffix="dagar" />
        <NumField label="eller efter" value={s.review.min_events} onChange={(n) => set("review", { min_events: n })} suffix="inloggningar" />
      </Row>
      <Row id="compliance">
        <NumField label="Tidigast" value={s.compliance.min_days_since_payment} onChange={(n) => set("compliance", { min_days_since_payment: n })} suffix="dagar efter betalning" />
      </Row>
      <Row id="stale_checkin">
        <NumField label="Tidigast" value={s.stale_checkin.min_days_since_payment} onChange={(n) => set("stale_checkin", { min_days_since_payment: n })} suffix="dagar efter betalning" />
        <NumField label="Varna efter" value={s.stale_checkin.threshold_hours} onChange={(n) => set("stale_checkin", { threshold_hours: n })} suffix="timmar incheckad" />
      </Row>
      <Row id="price_hike" />
      <Row id="coupon" />
      <div className="px-4 py-3">
        <button onClick={onSave} disabled={saving} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">
          {saving ? "Sparar…" : "Spara"}
        </button>
      </div>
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
