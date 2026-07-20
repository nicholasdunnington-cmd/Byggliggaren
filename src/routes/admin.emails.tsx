import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { adminListEmailActivity } from "@/lib/admin-emails.functions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Mail, Clock } from "lucide-react";

export const Route = createFileRoute("/admin/emails")({
  head: () => ({
    meta: [{ title: "Mailaktivitet – Admin – Byggliggaren" }, { name: "robots", content: "noindex" }],
  }),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData({
      queryKey: ["admin", "email-activity"],
      queryFn: () => adminListEmailActivity(),
    });
  },
  errorComponent: ({ error }) => (
    <div className="text-sm text-destructive">Kunde inte ladda: {error.message}</div>
  ),
  component: EmailActivityPage,
});

function formatDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("sv-SE", { dateStyle: "short", timeStyle: "short" });
}

function statusBadge(status: string) {
  const map: Record<string, string> = {
    sent: "bg-green-500/15 text-green-600",
    opened: "bg-emerald-500/20 text-emerald-700",
    pending: "bg-yellow-500/15 text-yellow-700",
    failed: "bg-red-500/15 text-red-600",
    dlq: "bg-red-500/15 text-red-600",
    suppressed: "bg-muted text-muted-foreground",
    bounced: "bg-red-500/15 text-red-600",
    complained: "bg-red-500/15 text-red-600",
    planned: "bg-blue-500/15 text-blue-600",
    already_active: "bg-muted text-muted-foreground",
    already_sent: "bg-muted text-muted-foreground",
  };
  const label = status === "opened" ? "öppnat" : status;
  return <Badge className={map[status] ?? "bg-muted"}>{label}</Badge>;
}

function EmailActivityPage() {
  const { data } = useSuspenseQuery({
    queryKey: ["admin", "email-activity"],
    queryFn: () => adminListEmailActivity(),
  });

  const activation = data.logs.filter((l) => l.template_name === "activation-reminder");
  const renewal = data.logs.filter((l) => l.template_name === "renewal-reminder");
  const other = data.logs.filter(
    (l) => l.template_name !== "activation-reminder" && l.template_name !== "renewal-reminder",
  );

  return (
    <div className="space-y-6">
      <Link
        to="/admin"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Tillbaka
      </Link>

      <div>
        <h1 className="text-2xl font-semibold">Mailaktivitet</h1>
        <p className="text-sm text-muted-foreground">Skickade och planerade automatiska mail.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4" /> Planerade aktiveringspåminnelser
          </CardTitle>
          <CardDescription>
            Användare som registrerat sig senaste 48h. Skickas ~24h efter registrering (cron 08:00).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.planned.length === 0 ? (
            <p className="text-sm text-muted-foreground">Inga användare i fönstret.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3">E-post</th>
                    <th className="py-2 pr-3">Registrerad</th>
                    <th className="py-2 pr-3">Planerad utskick</th>
                    <th className="py-2 pr-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.planned.map((p) => (
                    <tr key={p.user_id} className="border-t border-border">
                      <td className="py-2 pr-3">{p.email}</td>
                      <td className="py-2 pr-3">{formatDateTime(p.created_at)}</td>
                      <td className="py-2 pr-3">{formatDateTime(p.scheduled_for)}</td>
                      <td className="py-2 pr-3">{statusBadge(p.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <EmailLogTable title="Aktiveringspåminnelser" rows={activation} />
      <EmailLogTable title="Förnyelsepåminnelser" rows={renewal} />
      <EmailLogTable title="Övriga mail" rows={other} />
    </div>
  );
}

function EmailLogTable({
  title,
  rows,
}: {
  title: string;
  rows: Array<{
    id: string;
    message_id: string | null;
    template_name: string | null;
    recipient_email: string | null;
    status: string | null;
    error_message: string | null;
    created_at: string;
  }>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Mail className="h-4 w-4" /> {title}{" "}
          <span className="text-xs font-normal text-muted-foreground">({rows.length})</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Inga poster.</p>
        ) : (
          (() => {
            // Deduplicate by message_id, keeping latest status (opened > sent > pending)
            const statusRank: Record<string, number> = {
              opened: 5, sent: 4, dlq: 3, failed: 3, bounced: 3, complained: 3,
              suppressed: 2, pending: 1,
            };
            const byMsg = new Map<string, typeof rows[number]>();
            for (const r of rows) {
              const key = r.message_id ?? r.id;
              const prev = byMsg.get(key);
              if (!prev) { byMsg.set(key, r); continue; }
              const a = statusRank[r.status ?? ""] ?? 0;
              const b = statusRank[prev.status ?? ""] ?? 0;
              if (a > b || (a === b && r.created_at > prev.created_at)) byMsg.set(key, r);
            }
            const deduped = Array.from(byMsg.values()).sort((a, b) =>
              b.created_at.localeCompare(a.created_at),
            );
            const openedCount = deduped.filter((r) => r.status === "opened").length;
            return (
              <>
                <div className="text-xs text-muted-foreground mb-2">
                  {deduped.length} mail · {openedCount} öppnade
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-left text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Tid</th>
                        <th className="py-2 pr-3">Mottagare</th>
                        <th className="py-2 pr-3">Mall</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 pr-3">Fel</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deduped.slice(0, 100).map((r) => (
                        <tr key={r.id} className="border-t border-border">
                          <td className="py-2 pr-3 whitespace-nowrap">{formatDateTime(r.created_at)}</td>
                          <td className="py-2 pr-3">{r.recipient_email}</td>
                          <td className="py-2 pr-3 text-muted-foreground">{r.template_name}</td>
                          <td className="py-2 pr-3">{statusBadge(r.status ?? "")}</td>
                          <td className="py-2 pr-3 text-destructive text-xs">{r.error_message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            );
          })()
        )}
      </CardContent>
    </Card>
  );
}
