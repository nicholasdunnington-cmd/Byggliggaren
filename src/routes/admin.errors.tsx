import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminListErrorLogs, adminClearErrorLogs, adminResolveErrorLog } from "@/lib/error-logs.functions";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useState } from "react";
import { AlertTriangle, Trash2, ChevronDown, ChevronRight, User, Check, RotateCcw, CheckCircle2, Wand2 } from "lucide-react";
import { LedgerHealthcheck } from "@/components/admin/LedgerHealthcheck";
import { PageSpeedMonitor } from "@/components/admin/PageSpeedMonitor";

function buildLovablePrompt(row: {
  message: string;
  reason?: string | null;
  path?: string | null;
  source?: string | null;
  stack?: string | null;
}) {
  const lines = [
    "Åtgärda följande fel som loggats i produktionen:",
    "",
    `Meddelande: ${row.message}`,
  ];
  if (row.reason) lines.push(`Anledning: ${row.reason}`);
  if (row.path) lines.push(`Sida/route: ${row.path}`);
  if (row.source) lines.push(`Källa: ${row.source}`);
  if (row.stack) {
    lines.push("", "Stack trace:", "```", row.stack.slice(0, 2000), "```");
  }
  lines.push(
    "",
    "Hitta grundorsaken, fixa buggen och se till att felet inte kan inträffa igen. Lägg vid behov till felhantering och loggning.",
  );
  return lines.join("\n");
}

function lovableFixUrl(row: Parameters<typeof buildLovablePrompt>[0]) {
  const prompt = buildLovablePrompt(row);
  return `https://lovable.dev/?prompt=${encodeURIComponent(prompt)}`;
}

export const Route = createFileRoute("/admin/errors")({
  component: AdminErrors,
});

function fmtTs(s: string) {
  return new Date(s).toLocaleString("sv-SE");
}

function AdminErrors() {
  const listFn = useServerFn(adminListErrorLogs);
  const clearFn = useServerFn(adminClearErrorLogs);
  const resolveFn = useServerFn(adminResolveErrorLog);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "error-logs"],
    queryFn: () => listFn(),
    refetchInterval: 30_000,
  });
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [showResolved, setShowResolved] = useState(false);

  const clear = useMutation({
    mutationFn: () => clearFn(),
    onSuccess: () => {
      toast.success("Felloggen rensad");
      qc.invalidateQueries({ queryKey: ["admin", "error-logs"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const resolve = useMutation({
    mutationFn: (v: { id: string; resolved: boolean }) => resolveFn({ data: v }),
    onSuccess: (_d, v) => {
      toast.success(v.resolved ? "Markerad som åtgärdad" : "Återöppnad");
      qc.invalidateQueries({ queryKey: ["admin", "error-logs"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rows = (data ?? []).filter((r) => showResolved || !r.resolved_at);
  const unresolvedCount = (data ?? []).filter((r) => !r.resolved_at).length;
  const resolvedCount = (data ?? []).length - unresolvedCount;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Felloggar</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Alla felmeddelanden som användare och besökare har fått (senaste 500). Uppdateras automatiskt.
          </p>
          {data?.length ? (
            <p className="text-xs text-muted-foreground mt-2">
              {unresolvedCount} öppna · {resolvedCount} åtgärdade
            </p>
          ) : null}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowResolved((s) => !s)}>
            {showResolved ? "Dölj åtgärdade" : "Visa åtgärdade"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (confirm("Rensa hela felloggen?")) clear.mutate();
            }}
            disabled={clear.isPending || !data?.length}
          >
            <Trash2 className="h-4 w-4 mr-1" /> Rensa
          </Button>
        </div>
      </div>

      <PageSpeedMonitor />
      <LedgerHealthcheck />

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Laddar…</p>
      ) : !rows.length ? (
        <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          {data?.length ? "Inga öppna fel – allt är åtgärdat 🎉" : "Inga fel loggade ännu."}
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card divide-y divide-border">
          {rows.map((row) => {
            const isOpen = open[row.id];
            const isResolved = !!row.resolved_at;
            return (
              <div key={row.id} className={`p-3 ${isResolved ? "opacity-60" : ""}`}>
                <div className="flex items-start gap-3">
                  <button
                    className="flex-1 flex items-start gap-3 text-left min-w-0"
                    onClick={() => setOpen((o) => ({ ...o, [row.id]: !o[row.id] }))}
                  >
                    {isResolved ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span>{fmtTs(row.ts)}</span>
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {row.user_email ?? (row.user_id ? row.user_id.slice(0, 8) : "Ej inloggad")}
                        </span>
                        {row.path && <span className="font-mono truncate">{row.path}</span>}
                        {row.source && (
                          <span className="px-1.5 py-0.5 rounded bg-surface border border-border">{row.source}</span>
                        )}
                        {isResolved && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Åtgärdad {fmtTs(row.resolved_at!)}
                          </span>
                        )}
                      </div>
                      <p className={`text-sm font-medium mt-1 break-words ${isResolved ? "line-through text-muted-foreground" : "text-foreground"}`}>
                        {row.message}
                      </p>
                      {row.reason && !isOpen && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{row.reason}</p>
                      )}
                    </div>
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    )}
                  </button>
                  <div className="flex flex-col gap-1.5 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                      title="Öppna i Lovable för att åtgärda"
                    >
                      <a
                        href={lovableFixUrl(row)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <Wand2 className="h-3.5 w-3.5 mr-1" /> Åtgärda i Lovable
                      </a>
                    </Button>
                    <Button
                      variant={isResolved ? "ghost" : "outline"}
                      size="sm"
                      disabled={resolve.isPending}
                      onClick={() => resolve.mutate({ id: row.id, resolved: !isResolved })}
                      title={isResolved ? "Återöppna" : "Markera som åtgärdad"}
                    >
                      {isResolved ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5 mr-1" /> Återöppna
                        </>
                      ) : (
                        <>
                          <Check className="h-3.5 w-3.5 mr-1" /> Åtgärdad
                        </>
                      )}
                    </Button>
                  </div>
                </div>
                {isOpen && (
                  <div className="mt-2 ml-7 space-y-2 text-xs">
                    {row.reason && (
                      <div>
                        <div className="font-semibold text-muted-foreground mb-0.5">Anledning</div>
                        <div className="font-mono break-words">{row.reason}</div>
                      </div>
                    )}
                    {row.stack && (
                      <div>
                        <div className="font-semibold text-muted-foreground mb-0.5">Stack</div>
                        <pre className="font-mono whitespace-pre-wrap break-words bg-surface border border-border rounded p-2 max-h-64 overflow-auto">
                          {row.stack}
                        </pre>
                      </div>
                    )}
                    {row.user_agent && (
                      <div>
                        <div className="font-semibold text-muted-foreground mb-0.5">User agent</div>
                        <div className="font-mono break-words text-muted-foreground">{row.user_agent}</div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
