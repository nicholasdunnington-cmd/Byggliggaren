import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ekAccess } from "@/lib/ek-billing";

export const Route = createFileRoute("/admin/entreprenadkoll")({
  head: () => ({ meta: [
    { title: "Superadmin – Entreprenadkoll | Byggliggaren" },
    { name: "description", content: "Konton, provperioder och abonnemang i Entreprenadkoll." },
    { property: "og:title", content: "Superadmin – Entreprenadkoll | Byggliggaren" },
    { property: "og:description", content: "Konton, provperioder och abonnemang i Entreprenadkoll." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminEntreprenadkoll,
});

const when = (iso: string | null) => iso ? new Date(iso).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "short", timeStyle: "short" }) : "–";
const dayOnly = (iso: string | null) => iso ? new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" }) : "–";

function AdminEntreprenadkoll() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-ek-overview"],
    queryFn: async () => {
      const { data: rows, error: failure } = await supabase.rpc("ek_admin_overview");
      if (failure) throw failure;
      return rows ?? [];
    },
  });
  const now = Date.now();
  const rows = (data ?? []).map(row => ({ ...row, access: ekAccess(row, now) }));
  const count = (state: string) => rows.filter(row => row.access.state === state).length;
  const paying = rows.filter(row => row.access.state === "subscribed" && row.subscription_status !== "trialing" && row.stripe_env !== "sandbox").length;

  return <div className="space-y-5">
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Entreprenadkoll</h1>
      <p className="mt-1 text-sm text-muted-foreground">Konton, provperioder och abonnemang. Avtalstexter och kundernas personnummer visas aldrig här.</p>
    </div>
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {[["Konton", rows.length], ["I provperiod", count("trial")], ["Abonnemang", count("subscribed")], ["Betalande (329 kr/mån)", paying]].map(([label, value]) =>
        <div key={label} className="rounded-lg border border-border bg-card p-4"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd></div>)}
    </dl>
    {isLoading && <p className="text-sm text-muted-foreground">Hämtar…</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error instanceof Error ? error.message : "Kunde inte hämta konton."}</p>}
    {data && rows.length === 0 && <p className="text-sm text-muted-foreground">Inga konton ännu.</p>}
    {rows.length > 0 && <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-muted/50 text-xs text-muted-foreground"><tr>
          <th className="px-3 py-2 font-medium">Konto</th><th className="px-3 py-2 font-medium">Skapat</th><th className="px-3 py-2 font-medium">Status</th>
          <th className="px-3 py-2 text-right font-medium">Jobb (klartecken)</th><th className="px-3 py-2 text-right font-medium">Tillägg (klartecken)</th><th className="px-3 py-2 font-medium">Senast aktiv</th>
        </tr></thead>
        <tbody>{rows.map(row => <tr key={row.user_id} className="border-t border-border">
          <td className="px-3 py-2">{row.email ?? "Borttaget konto"}</td>
          <td className="px-3 py-2 whitespace-nowrap">{dayOnly(row.created_at)}</td>
          <td className="px-3 py-2">
            {row.access.state === "trial" && `Provperiod, ${row.access.daysLeft} dagar kvar`}
            {row.access.state === "ended" && (row.subscription_status === "none" ? "Provperiod slut" : "Abonnemang avslutat")}
            {row.access.state === "subscribed" && `${row.subscription_status === "trialing" ? "Abonnemang, första betalning" : row.access.pastDue ? "Betalning misslyckad, förfaller" : row.access.cancels ? "Uppsagt, gäller till" : "Aktivt, förnyas"} ${dayOnly(row.current_period_end)}${row.stripe_env === "sandbox" ? " (test)" : ""}`}
          </td>
          <td className="px-3 py-2 text-right tabular-nums">{row.jobs} ({row.approved_jobs})</td>
          <td className="px-3 py-2 text-right tabular-nums">{row.changes} ({row.approved_changes})</td>
          <td className="px-3 py-2 whitespace-nowrap">{when(row.last_activity)}</td>
        </tr>)}</tbody>
      </table>
    </div>}
  </div>;
}
