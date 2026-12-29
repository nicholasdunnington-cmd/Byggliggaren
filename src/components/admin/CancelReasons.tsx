import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown } from "lucide-react";
import { adminNoticeOverview } from "@/lib/notices.functions";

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

/** Skäl som kunder angett vid uppsägning. Hopfälld tills den öppnas, och läser först då. */
export function CancelReasons() {
  const [open, setOpen] = useState(false);
  const fn = useServerFn(adminNoticeOverview);
  const { data, isLoading } = useQuery({ queryKey: ["admin", "notice-overview"], queryFn: () => fn(), staleTime: 60_000, enabled: open });
  const list = data?.cancellations ?? [];
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of list) m.set(c.reason, (m.get(c.reason) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [list]);
  const total = list.length;

  return (
    <div className="rounded-md border border-border bg-card overflow-hidden">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-2.5 text-left">
        <span className="min-w-0">
          <span className="block text-sm font-medium">Varför kunder valt att lämna</span>
          <span className="block text-xs text-muted-foreground">Skäl som angetts vid uppsägning av projekt.</span>
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {!open ? null : isLoading ? (
        <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">Laddar…</p>
      ) : total === 0 ? (
        <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">Inga uppsägningar med angivet skäl.</p>
      ) : (
        <>
          <div className="space-y-2 border-y border-border px-4 py-3">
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
