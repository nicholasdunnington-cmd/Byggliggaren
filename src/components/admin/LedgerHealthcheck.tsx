import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CheckCircle2, AlertTriangle, XCircle, MinusCircle, ShieldCheck, Download, Play } from "lucide-react";
import { adminRunLedgerHealthcheck, adminExportLedgerBackup } from "@/lib/ledger-health.functions";

type Status = "ok" | "warn" | "fail" | "skip";

const ICONS: Record<Status, React.ReactNode> = {
  ok: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
  warn: <AlertTriangle className="h-4 w-4 text-amber-600" />,
  fail: <XCircle className="h-4 w-4 text-destructive" />,
  skip: <MinusCircle className="h-4 w-4 text-muted-foreground" />,
};

export function LedgerHealthcheck() {
  const runFn = useServerFn(adminRunLedgerHealthcheck);
  const exportFn = useServerFn(adminExportLedgerBackup);
  const [result, setResult] = useState<Awaited<ReturnType<typeof adminRunLedgerHealthcheck>> | null>(null);

  const run = useMutation({
    mutationFn: () => runFn(),
    onSuccess: (d) => {
      setResult(d);
      if (d.overall === "ok") toast.success("Personalliggaren fungerar som utlovat");
      else if (d.overall === "warn") toast.warning("Kontrollen hittade saker att titta på");
      else toast.error("Kontrollen hittade allvarliga fel");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const backup = useMutation({
    mutationFn: () => exportFn(),
    onSuccess: (d) => {
      const blob = new Blob(["\uFEFF" + d.csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `personalliggare-backup-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${d.count} registreringar sparade`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-base font-semibold flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" /> Kontroll av personalliggaren
          </h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-xl">
            Kontrollerar att kundernas in- och utcheckningar registreras, sparas och går att visa vid en kontroll – och
            att det finns en säkerhetskopia.
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => run.mutate()} disabled={run.isPending}>
            <Play className="h-4 w-4 mr-1" /> {run.isPending ? "Kontrollerar…" : "Kör kontroll"}
          </Button>
          <Button size="sm" variant="outline" onClick={() => backup.mutate()} disabled={backup.isPending}>
            <Download className="h-4 w-4 mr-1" /> {backup.isPending ? "Hämtar…" : "Ladda ner säkerhetskopia"}
          </Button>
        </div>
      </div>

      {result ? (
        <div className="mt-4 space-y-2">
          <p className="text-xs text-muted-foreground">
            Kontrollen kördes {new Date(result.ranAt).toLocaleString("sv-SE")} ·{" "}
            {result.overall === "ok"
              ? "allt fungerar"
              : result.overall === "warn"
                ? "fungerar, men något bör ses över"
                : "något fungerar inte"}
          </p>
          <div className="divide-y divide-border border border-border rounded-md">
            {result.checks.map((c) => (
              <div key={c.id} className="p-3 flex items-start gap-3">
                <span className="mt-0.5">{ICONS[c.status as Status]}</span>
                <div className="min-w-0">
                  <div className="text-sm font-medium">{c.title}</div>
                  <p className="text-sm text-muted-foreground">{c.detail}</p>
                  {c.items?.length ? (
                    <ul className="mt-1 text-xs text-muted-foreground list-disc pl-4 space-y-0.5">
                      {c.items.map((i, n) => (
                        <li key={n}>{i}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
