import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ekAccess } from "@/lib/ek-billing";
import { EK_USAGE_FILTERS, ekUsage, ekUsageSummary, type EkUsageFilter } from "@/lib/ek-usage";

const when = (iso: string | null) => iso ? new Date(iso).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "short", timeStyle: "short" }) : "–";
const dayOnly = (iso: string | null) => iso ? new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" }) : "–";

export function EkAccountsOverview() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-ek-overview"],
    queryFn: async () => {
      const { data: rows, error: failure } = await supabase.rpc("ek_admin_overview");
      if (failure) throw failure;
      return rows ?? [];
    },
  });
  const [filter, setFilter] = useState<EkUsageFilter>("all");
  const now = Date.now();
  const all = (data ?? []).map(row => ({ ...row, access: ekAccess(row, now), usage: ekUsage(row) }));
  const summary = ekUsageSummary(all);
  const rows = all.filter(row => filter === "all" || (filter === "active" ? row.usage.active : row.usage.paying));

  return <div className="space-y-5">
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Entreprenadkoll</h1>
      <p className="mt-1 text-sm text-muted-foreground">Konton och hur långt de har kommit i verktyget. En kund räknas som aktiv när minst ett jobb är sparat. Avtalstexter och kundernas personnummer visas aldrig här.</p>
    </div>
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {[["Konton", summary.accounts], ["Skapat jobb", summary.active], ["Skickat offert", summary.sent], ["Fått klartecken", summary.approved], ["I provperiod", all.filter(row => row.access.state === "trial").length], ["Betalande (329 kr/mån)", summary.paying]].map(([label, value]) =>
        <div key={label} className="rounded-lg border border-border bg-card p-4"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd></div>)}
    </dl>
    <div role="group" aria-label="Visa konton" className="flex flex-wrap gap-2">
      {EK_USAGE_FILTERS.map(choice => <button key={choice.id} type="button" aria-pressed={filter === choice.id} onClick={() => setFilter(choice.id)} className={`min-h-9 rounded-full border px-4 text-sm font-medium ${filter === choice.id ? "border-foreground bg-foreground text-background" : "border-border bg-card text-foreground"}`}>{choice.label}</button>)}
    </div>
    {isLoading && <p className="text-sm text-muted-foreground">Hämtar…</p>}
    {error && <p role="alert" className="text-sm text-destructive">{error instanceof Error ? error.message : "Kunde inte hämta konton."}</p>}
    {data && rows.length === 0 && <p className="text-sm text-muted-foreground">{all.length === 0 ? "Inga konton ännu." : "Inga konton i det här urvalet."}</p>}
    {rows.length > 0 && <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full min-w-[860px] text-left text-sm">
        <thead className="bg-muted/50 text-xs text-muted-foreground"><tr>
          <th className="px-3 py-2 font-medium">Konto</th><th className="px-3 py-2 font-medium">Skapat</th><th className="px-3 py-2 font-medium">Status</th>
          <th className="px-3 py-2 text-right font-medium">Jobb</th><th className="px-3 py-2 text-right font-medium">Skickade</th><th className="px-3 py-2 text-right font-medium">Klartecken</th><th className="px-3 py-2 text-right font-medium">Tillägg (klartecken)</th><th className="px-3 py-2 font-medium">Senast aktiv</th>
        </tr></thead>
        <tbody>{rows.map(row => <tr key={row.user_id} className="border-t border-border">
          <td className="px-3 py-2">{row.firm_name ? <><span className="block font-medium">{row.firm_name}</span><span className="block text-xs text-muted-foreground">{row.email ?? "Borttaget konto"}</span></> : row.email ?? "Borttaget konto"}</td>
          <td className="px-3 py-2 whitespace-nowrap">{dayOnly(row.created_at)}</td>
          <td className="px-3 py-2">
            {row.access.state === "trial" && `Provperiod, ${row.access.daysLeft} dagar kvar`}
            {row.access.state === "ended" && (row.subscription_status === "none" ? "Provperiod slut" : "Abonnemang avslutat")}
            {row.access.state === "subscribed" && `${row.subscription_status === "trialing" ? "Abonnemang, första betalning" : row.access.pastDue ? "Betalning misslyckad, förfaller" : row.access.cancels ? "Uppsagt, gäller till" : "Aktivt, förnyas"} ${dayOnly(row.current_period_end)}${row.stripe_env === "sandbox" ? " (test)" : ""}`}
          </td>
          <td className="px-3 py-2 text-right tabular-nums">{row.jobs}</td><td className="px-3 py-2 text-right tabular-nums">{row.sent_jobs}</td><td className="px-3 py-2 text-right tabular-nums">{row.approved_jobs}</td>
          <td className="px-3 py-2 text-right tabular-nums">{row.changes} ({row.approved_changes})</td>
          <td className="px-3 py-2 whitespace-nowrap">{when(row.last_activity)}</td>
        </tr>)}</tbody>
      </table>
    </div>}
  </div>;
}
