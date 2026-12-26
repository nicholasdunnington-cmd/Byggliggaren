import { Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchCheckIns } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTime, formatTime } from "@/lib/presence";

type Row = {
  id: string;
  employee_id: string;
  type: string;
  ts: string;
  employees?: { name: string; role: string | null; phone?: string | null; companies?: { name: string } | null } | null;
};

type Entry = {
  id: string;
  name: string;
  phone: string;
  company: string;
  role: string;
  ts: string;
  type: string;
};

function isToday(iso: string) {
  const fmt = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
  return fmt(new Date(iso)) === fmt(new Date());
}

function group(rows: Row[]) {
  const latest = new Map<string, Row>();
  for (const r of rows) if (!latest.has(r.employee_id)) latest.set(r.employee_id, r);

  const arrivedToday: Entry[] = [];
  const stillIn: Entry[] = [];
  const leftToday: Entry[] = [];

  for (const [eid, r] of latest) {
    if (!r.employees) continue;
    const e: Entry = {
      id: eid,
      name: r.employees.name,
      phone: r.employees.phone ?? "",
      company: r.employees.companies?.name ?? "—",
      role: r.employees.role ?? "",
      ts: r.ts,
      type: r.type,
    };
    if (r.type === "in") (isToday(r.ts) ? arrivedToday : stillIn).push(e);
    else if (r.type === "out" && isToday(r.ts)) leftToday.push(e);
  }
  const byTs = (a: Entry, b: Entry) => b.ts.localeCompare(a.ts);
  return {
    arrivedToday: arrivedToday.sort(byTs),
    stillIn: stillIn.sort(byTs),
    leftToday: leftToday.sort(byTs),
  };
}

export function PresenceBoard({ projectId, compactEmpty = false }: { projectId: string; compactEmpty?: boolean }) {
  const { data, refetch } = useQuery({ queryKey: ["checkins", projectId], queryFn: () => fetchCheckIns(projectId) });

  useEffect(() => {
    const ch = supabase
      .channel("board-" + projectId)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "check_ins", filter: `project_id=eq.${projectId}` },
        () => refetch(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [projectId, refetch]);

  const rows = (data ?? []) as Row[];
  const g = group(rows);

  if (compactEmpty && !data) return <p className="text-sm text-muted-foreground">Laddar…</p>;
  if (compactEmpty && g.arrivedToday.length + g.stillIn.length + g.leftToday.length === 0) {
    return <p className="text-sm text-muted-foreground">Ingen är incheckad just nu.</p>;
  }

  return (
    <div className="space-y-6">
      <Section
        title="Anlänt idag"
        count={g.arrivedToday.length}
        entries={g.arrivedToday}
        status="INNE"
        tone="success"
        empty="Ingen har checkat in idag."
      />
      <Section
        title="Anlänt tidigare utan registrerad utcheckning"
        count={g.stillIn.length}
        entries={g.stillIn}
        status="INNE*"
        tone="warning"
        empty="Inga öppna incheckningar från tidigare dagar."
        showDate
      />
      <Section
        title="Lämnat idag"
        count={g.leftToday.length}
        entries={g.leftToday}
        status="GÅTT"
        tone="destructive"
        empty="Ingen har checkat ut idag."
      />
    </div>
  );
}

function Section({
  title,
  count,
  entries,
  status,
  tone,
  empty,
  showDate,
}: {
  title: string;
  count: number;
  entries: Entry[];
  status: string;
  tone: "success" | "warning" | "destructive";
  empty: string;
  showDate?: boolean;
}) {
  const bar =
    tone === "success" ? "bg-success" : tone === "warning" ? "bg-warning" : "bg-destructive";
  const text =
    tone === "success" ? "text-success" : tone === "warning" ? "text-warning" : "text-destructive";

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-2">
        <h3 className="text-sm font-medium text-muted-foreground">
          {title} <span className="tabular-nums">({count})</span>
        </h3>
      </div>
      <div className="h-0.5 w-full bg-primary/20 rounded-full mb-2" />
      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground py-3">{empty}</p>
      ) : (
        <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <table className="w-full text-sm min-w-[560px]">
            <thead className="text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 pr-3 font-semibold">Namn</th>
                <th className="py-2 pr-3 font-semibold">Mobilnummer</th>
                <th className="py-2 pr-3 font-semibold">Företag</th>
                <th className="py-2 font-semibold">Senaste händelse</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {entries.map((e) => (
                <tr key={e.id}>
                  <td className="py-2 pr-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2">
                      <span className={`h-4 w-0.5 rounded-full ${bar}`} />
                      <span className={`font-medium ${text}`}>{status}</span>
                    </span>
                  </td>
                  <td className="py-2 pr-3 font-medium whitespace-nowrap">{e.name}</td>
                  <td className="py-2 pr-3 text-muted-foreground whitespace-nowrap">{e.phone || "—"}</td>
                  <td className="py-2 pr-3 text-muted-foreground whitespace-nowrap">{e.company}</td>
                  <td className="py-2 font-mono text-xs whitespace-nowrap">
                    {showDate ? formatDateTime(e.ts) : formatTime(e.ts)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Kompakt statusrad för översikten; hela listan finns under fliken På plats. */
export function PresenceSummary({ projectId }: { projectId: string }) {
  const { data } = useQuery({ queryKey: ["checkins", projectId], queryFn: () => fetchCheckIns(projectId) });
  const g = group((data ?? []) as Row[]);
  const inside = g.arrivedToday.length + g.stillIn.length;
  return (
    <Link to="/projects/$id/live" params={{ id: projectId }} className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-4 py-3 text-sm hover:bg-muted/40 transition-colors">
      <span><span className="font-semibold">{inside}</span> på plats just nu · {g.leftToday.length} har lämnat idag</span>
      <span className="text-primary text-xs font-medium">Visa →</span>
    </Link>
  );
}
