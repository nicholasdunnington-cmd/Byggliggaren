import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { fetchCheckIns } from "@/lib/queries";
import { formatDateTime } from "@/lib/presence";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { exportCsv, exportPdf } from "@/lib/export";

export const Route = createFileRoute("/projects/$id/history")({
  component: History,
});

function History() {
  const { id } = useParams({ from: "/projects/$id/history" });
  const { data } = useQuery({ queryKey: ["checkins", id], queryFn: () => fetchCheckIns(id) });
  const [date, setDate] = useState("");

  const rows = useMemo(() => {
    const list = data ?? [];
    if (!date) return list;
    return list.filter((r: any) => r.ts.startsWith(date));
  }, [data, date]);

  return (
    <div>
      <div className="flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h2 className="text-lg font-semibold">Historik</h2>
        <div className="flex items-center gap-2">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-auto" />
          <Button variant="outline" size="sm" onClick={() => exportCsv(rows)}><Download className="h-4 w-4 mr-1.5" />CSV</Button>
          <Button variant="outline" size="sm" onClick={() => exportPdf(rows)}><Download className="h-4 w-4 mr-1.5" />PDF</Button>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-8 text-center">Inga registreringar.</p>
      ) : (
        <div className="border border-border rounded-md bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
              <tr><th className="px-4 py-2.5">Tid</th><th className="px-4 py-2.5">Namn</th><th className="px-4 py-2.5">Företag</th><th className="px-4 py-2.5">Typ</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r: any) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-mono text-xs">{formatDateTime(r.ts)}</td>
                  <td className="px-4 py-2.5">{r.employees?.name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.employees?.companies?.name}</td>
                  <td className="px-4 py-2.5">
                    <span className={r.type === "in" ? "text-success font-medium" : "text-destructive font-medium"}>
                      {r.type === "in" ? "IN" : "UT"}
                    </span>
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
