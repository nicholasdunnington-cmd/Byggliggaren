import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { askConfirm } from "@/components/ConfirmHost";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchCheckIns } from "@/lib/queries";
import { peopleOnSite, type MusterRow } from "@/lib/muster";
import { splitRole } from "@/lib/safety-roles";
import { formatDateTime, formatTime } from "@/lib/presence";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/projects/$id/atersamling")({
  head: () => ({
    meta: [
      { title: "Återsamlingslista – Byggliggaren" },
      { name: "description", content: "Pricka av incheckade personer på återsamlingsplatsen vid larm eller utrymningsövning." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Återsamlingslista – Byggliggaren" },
      { property: "og:description", content: "Pricka av incheckade personer på återsamlingsplatsen vid larm eller utrymningsövning." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Muster,
});

type Marks = { startedAt: string; safe: Record<string, string> };

function Muster() {
  const { id } = useParams({ from: "/projects/$id/atersamling" });
  const key = `muster:${id}`;
  const { data, refetch } = useQuery({ queryKey: ["checkins", id], queryFn: () => fetchCheckIns(id), refetchInterval: 30000 });
  const [marks, setMarks] = useState<Marks | null>(null);
  const [onlyMissing, setOnlyMissing] = useState(false);

  useEffect(() => {
    try { const raw = localStorage.getItem(key); if (raw) setMarks(JSON.parse(raw)); } catch { /* ignore */ }
  }, [key]);
  useEffect(() => {
    const ch = supabase.channel("muster-" + id)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "check_ins", filter: `project_id=eq.${id}` }, () => refetch())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [id, refetch]);

  const save = (m: Marks | null) => { setMarks(m); if (m) localStorage.setItem(key, JSON.stringify(m)); else localStorage.removeItem(key); };
  const people = useMemo(() => peopleOnSite((data ?? []) as MusterRow[]), [data]);
  const safe = marks?.safe ?? {};
  const safeCount = people.filter((p) => safe[p.id]).length;
  const missing = people.length - safeCount;
  const shown = onlyMissing ? people.filter((p) => !safe[p.id]) : people;

  const toggle = (pid: string) => {
    const base = marks ?? { startedAt: new Date().toISOString(), safe: {} };
    const next = { ...base.safe };
    if (next[pid]) delete next[pid]; else next[pid] = new Date().toISOString();
    save({ ...base, safe: next });
  };

  return (
    <div className="space-y-4">
      <Link to="/projects/$id/live" params={{ id }} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> På plats
      </Link>
      <div>
        <h1 className="text-xl font-semibold">Återsamlingslista</h1>
        <p className="text-sm text-muted-foreground">Alla som är incheckade just nu. Pricka av dem som har kommit till återsamlingsplatsen.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-card p-4">
        <p className="text-lg font-semibold tabular-nums">
          {safeCount} av {people.length} i säkerhet
          {missing > 0 && <span className="ml-2 text-destructive">· {missing} saknas</span>}
        </p>
        <div className="flex gap-2">
          <Button size="sm" variant={onlyMissing ? "default" : "outline"} onClick={() => setOnlyMissing((v) => !v)}>
            {onlyMissing ? "Visa alla" : "Visa bara saknade"}
          </Button>
          {marks && (
            <Button size="sm" variant="ghost" onClick={() => { void askConfirm({ title: "Börja om avprickningen?", description: "Alla avprickade namn nollställs.", confirmLabel: "Börja om" }).then(ok => { if (ok) save(null); }); }}>Börja om</Button>
          )}
        </div>
      </div>
      {marks && <p className="text-xs text-muted-foreground">Avprickning startad {formatDateTime(marks.startedAt)}. Avprickningen sparas på den här enheten.</p>}

      {shown.length === 0 ? (
        <p className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          {people.length === 0 ? "Ingen är incheckad just nu." : "Alla är avprickade."}
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border bg-card">
          {shown.map((p) => {
            const ok = Boolean(safe[p.id]);
            const { tags } = splitRole(p.role);
            return (
              <li key={p.id} className="flex items-center gap-3 p-3">
                <button
                  type="button"
                  onClick={() => toggle(p.id)}
                  aria-pressed={ok}
                  aria-label={ok ? `Ångra avprickning av ${p.name}` : `Pricka av ${p.name}`}
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${ok ? "border-success bg-success text-success-foreground" : "border-border bg-background"}`}
                >
                  {ok && <Check className="h-6 w-6" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {p.name}
                    {tags.map((t) => <span key={t} className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary">{t}</span>)}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[p.company, ok ? `I säkerhet ${formatTime(safe[p.id]!)}` : p.earlierDay ? `Incheckad ${formatDateTime(p.since)} (ej utcheckad)` : `Incheckad ${formatTime(p.since)}`].filter(Boolean).join(" · ")}
                  </p>
                </div>
                {p.phone && (
                  <a href={`tel:${p.phone.replace(/\s/g, "")}`} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-medium text-primary">
                    <Phone className="h-4 w-4" /> Ring
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">Listan bygger på in- och utcheckningar i personalliggaren. Den som inte har checkat in syns inte här – följ alltid arbetsplatsens utrymningsrutin.</p>
    </div>
  );
}
