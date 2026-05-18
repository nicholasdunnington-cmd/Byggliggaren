import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { adminListSubscriptions } from "@/lib/admin.functions";
import { getStripeEnvironment } from "@/lib/stripe";

export const Route = createFileRoute("/admin/betalningar")({
  component: AdminPayments,
});

function fmtMoney(amount: number | null, currency: string | null) {
  if (amount == null || !currency) return "–";
  return new Intl.NumberFormat("sv-SE", { style: "currency", currency: currency.toUpperCase() }).format(amount / 100);
}

function fmtTs(s: number | null) {
  if (!s) return "–";
  return new Date(s * 1000).toLocaleDateString("sv-SE");
}

function badge(status: string | null) {
  const map: Record<string, string> = {
    active: "bg-success/15 text-success",
    trialing: "bg-primary/15 text-primary",
    past_due: "bg-warning/15 text-warning",
    canceled: "bg-muted text-muted-foreground",
    unpaid: "bg-destructive/15 text-destructive",
  };
  const cls = map[status ?? ""] ?? "bg-muted text-muted-foreground";
  return <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${cls}`}>{status ?? "okänd"}</span>;
}

function AdminPayments() {
  const env = getStripeEnvironment();
  const fn = useServerFn(adminListSubscriptions);
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "subs", env],
    queryFn: () => fn({ data: { environment: env } }),
  });

  const active = data?.filter((s) => s.status === "active" || s.status === "trialing").length ?? 0;
  const mrr = data?.reduce((sum, s) => {
    if (s.status !== "active" && s.status !== "trialing") return sum;
    if (!s.amount) return sum;
    const monthly = s.interval === "year" ? s.amount / 12 : s.amount;
    return sum + monthly;
  }, 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">Betalningar</h1>
          <p className="text-sm text-muted-foreground mt-1">Aktiva prenumerationer per projekt.</p>
        </div>
        <span className="text-xs uppercase tracking-wider text-muted-foreground border border-border rounded px-2 py-0.5">
          Miljö: {env === "live" ? "Live" : "Test"}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Stat label="Aktiva prenumerationer" value={active} />
        <Stat label="MRR" value={fmtMoney(mrr, data?.[0]?.currency ?? "sek")} />
        <Stat label="Projekt med Stripe" value={data?.length ?? 0} />
      </div>

      <div className="border border-border rounded-md bg-card overflow-hidden">
        {isLoading ? (
          <p className="p-6 text-sm text-muted-foreground">Hämtar från Stripe…</p>
        ) : !data || data.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">Inga prenumerationer än.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-2.5">Projekt</th>
                  <th className="text-left px-4 py-2.5">Ägare</th>
                  <th className="text-left px-4 py-2.5">Status</th>
                  <th className="text-left px-4 py-2.5">Belopp</th>
                  <th className="text-left px-4 py-2.5">Intervall</th>
                  <th className="text-left px-4 py-2.5">Nästa förnyelse</th>
                  <th className="text-left px-4 py-2.5">Säges upp?</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.map((s) => (
                  <tr key={s.project_id}>
                    <td className="px-4 py-2.5 font-medium">{s.project_name}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{s.owner_email ?? "–"}</td>
                    <td className="px-4 py-2.5">{badge(s.status)}</td>
                    <td className="px-4 py-2.5">{fmtMoney(s.amount, s.currency)}</td>
                    <td className="px-4 py-2.5">{s.interval ?? "–"}</td>
                    <td className="px-4 py-2.5">{fmtTs(s.current_period_end)}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{s.cancel_at_period_end ? "Ja" : "Nej"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="border border-border rounded-md bg-card px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-2xl font-semibold mt-0.5">{value}</div>
    </div>
  );
}
