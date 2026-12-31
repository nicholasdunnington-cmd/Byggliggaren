import { EkAccountsOverview } from "@/components/admin/EkAccountsOverview";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo, useState } from "react";
import { SiteFilter, SiteBadge, useAdminSite, matchesSite } from "@/components/admin/SiteFilter";
import { ArrowDown, ArrowUp, ArrowUpDown, FileText, Loader2 } from "lucide-react";
import { adminListReceipts, adminListSubscriptions } from "@/lib/admin.functions";
import { getStripeEnvironment } from "@/lib/stripe";
import { getReceiptPdf } from "@/utils/receipt-pdf.functions";
import { toast } from "sonner";
import { CouponSettings } from "@/components/admin/CouponSettings";
import { filterReceiptsByCustomer, listReceiptCustomers, receiptCustomerKey, sumReceipts } from "@/lib/receipt-customer-filter";
import { compareSubscriptionRenewal, DEFAULT_SUBSCRIPTION_SORT } from "@/lib/subscription-renewal-sort";

export const Route = createFileRoute("/admin/betalningar")({
  head: () => ({ meta: [
    { title: "Betalningar och kuponger – Byggliggaren Admin" },
    { name: "description", content: "Administrera betalningar och välj vilka sajter som visar kupongkampanjer." },
    { property: "og:title", content: "Betalningar och kuponger – Byggliggaren Admin" },
    { property: "og:description", content: "Administrera betalningar och kupongkampanjer per sajt." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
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

/** Förbetald = betalt men projektet har inte startat än. När startdatum nåtts → "aktiv". */
function isPrepaidPending(status: string | null, trialEnd: number | null, startDate: string | null) {
  if (status !== "trialing" || trialEnd == null || trialEnd * 1000 <= Date.now()) return false;
  if (!startDate) return false;
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
  return startDate.slice(0, 10) > today;
}

function badge(status: string | null, trialEnd: number | null, startDate: string | null = null) {
  const trialingNow = isPrepaidPending(status, trialEnd, startDate);
  const effective = trialingNow ? "trialing" : status === "trialing" ? "active" : status;
  const map: Record<string, string> = {
    active: "bg-success/15 text-success",
    trialing: "bg-primary/15 text-primary",
    past_due: "bg-warning/15 text-warning",
    canceled: "bg-muted text-muted-foreground",
    unpaid: "bg-destructive/15 text-destructive",
  };
  const labels: Record<string, string> = {
    active: "aktiv",
    trialing: "aktiv (förbetald period)",
    past_due: "obetald faktura",
    canceled: "arkiverad",
    unpaid: "obetald",
  };
  const cls = map[effective ?? ""] ?? "bg-muted text-muted-foreground";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${cls}`}>
      {labels[effective ?? ""] ?? effective ?? "okänd"}
    </span>
  );
}

type SubRow = {
  project_id: string;
  project_name: string;
  owner_email: string | null;
  status: string | null;
  trial_end: number | null;
  start_date?: string | null;
  amount: number | null;
  currency: string | null;
  interval: string | null;
  current_period_end: number | null;
  cancel_at_period_end: boolean | null;
};

type SubSortKey = "project" | "owner" | "status" | "amount" | "interval" | "renewal" | "cancel";

type SubFilter = "active" | "archived" | "unpaid" | "all";

/** Effektiv status: förbetald period visas bara innan projektet startat, sedan "active". */
function effectiveStatus(s: SubRow): string {
  if (isPrepaidPending(s.status, s.trial_end, s.start_date ?? null)) return "trialing";
  return s.status === "trialing" ? "active" : (s.status ?? "");
}

function statusLabel(s: SubRow) {
  return effectiveStatus(s) === "trialing" ? "aktiv (förbetald period)" : effectiveStatus(s);
}

function SortTh({
  label,
  sortKey,
  sort,
  onSort,
}: {
  label: string;
  sortKey: SubSortKey;
  sort: { key: SubSortKey; dir: "asc" | "desc" } | null;
  onSort: (key: SubSortKey) => void;
}) {
  const activeSort = sort?.key === sortKey;
  return (
    <th className="text-left px-4 py-2.5">
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="inline-flex items-center gap-1 uppercase tracking-wide hover:text-foreground"
      >
        {label}
        {activeSort ? (
          sort.dir === "asc" ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-40" />
        )}
      </button>
    </th>
  );
}

function AdminPayments() {
  const env = getStripeEnvironment();
  const listSubscriptions = useServerFn(adminListSubscriptions);
  const listReceipts = useServerFn(adminListReceipts);
  const fetchPdf = useServerFn(getReceiptPdf);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [subSort, setSubSort] = useState<{ key: SubSortKey; dir: "asc" | "desc" }>(DEFAULT_SUBSCRIPTION_SORT);
  const [subFilter, setSubFilter] = useState<SubFilter>("active");
  const [site, setSite] = useAdminSite();
  const { data: rawSubs, isLoading } = useQuery({
    queryKey: ["admin", "subs", env],
    queryFn: () => listSubscriptions({ data: { environment: env } }),
  });
  const data = useMemo(
    () => rawSubs?.filter((s) => matchesSite(site, (s as { site_brand?: string }).site_brand)),
    [rawSubs, site],
  );

  function toggleSubSort(key: SubSortKey) {
    setSubSort((cur) =>
      cur?.key === key
        ? cur.dir === "asc"
          ? { key, dir: "desc" }
          : DEFAULT_SUBSCRIPTION_SORT
        : { key, dir: "asc" },
    );
  }

  const sortedSubs = useMemo(() => {
    const rows = (data ?? []) as SubRow[];
    const dir = subSort.dir === "asc" ? 1 : -1;
    const val = (s: SubRow): string | number => {
      switch (subSort.key) {
        case "project": return s.project_name.toLowerCase();
        case "owner": return (s.owner_email ?? "").toLowerCase();
        case "status": return statusLabel(s);
        case "amount": return s.amount ?? -1;
        case "interval": return s.interval ?? "";
        case "renewal": return s.current_period_end ?? 0;
        case "cancel": return s.cancel_at_period_end ? 1 : 0;
      }
    };
    return [...rows].sort((a, b) => {
      if (subSort.key === "renewal") return compareSubscriptionRenewal(a.current_period_end, b.current_period_end, subSort.dir);
      const va = val(a);
      const vb = val(b);
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
      return String(va).localeCompare(String(vb), "sv-SE") * dir;
    });
  }, [data, subSort]);

  const subCounts = useMemo(() => {
    const rows = (data ?? []) as SubRow[];
    const c = { active: 0, archived: 0, unpaid: 0, all: rows.length };
    for (const s of rows) {
      const st = effectiveStatus(s);
      if (st === "active" || st === "trialing") c.active++;
      else if (st === "canceled") c.archived++;
      else if (st === "past_due" || st === "unpaid") c.unpaid++;
    }
    return c;
  }, [data]);

  const filteredSubs = useMemo(() => {
    if (subFilter === "all") return sortedSubs;
    return sortedSubs.filter((s) => {
      const st = effectiveStatus(s);
      if (subFilter === "active") return st === "active" || st === "trialing";
      if (subFilter === "archived") return st === "canceled";
      return st === "past_due" || st === "unpaid";
    });
  }, [sortedSubs, subFilter]);
  const { data: rawReceipts, isLoading: receiptsLoading } = useQuery({
    queryKey: ["admin", "receipts"],
    queryFn: () => listReceipts({ data: { environment: env } }),
  });
  const receipts = useMemo(
    () => rawReceipts?.filter((r) => matchesSite(site, (r as { site_brand?: string }).site_brand)),
    [rawReceipts, site],
  );
  const [customerKey, setCustomerKey] = useState<string | null>(null);
  const customers = useMemo(() => listReceiptCustomers(receipts ?? []), [receipts]);
  const activeCustomer = customers.find((c) => c.key === customerKey) ?? null;
  const shownReceipts = useMemo(
    () => filterReceiptsByCustomer(receipts ?? [], activeCustomer ? activeCustomer.key : null),
    [receipts, activeCustomer],
  );
  const shownTotals = useMemo(() => sumReceipts(shownReceipts), [shownReceipts]);

  async function downloadAppPdf(receiptId: string) {
    setDownloading(receiptId);
    try {
      const { base64, filename } = await fetchPdf({ data: { receiptId } });
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const win = window.open(url, "_blank");
      if (!win) {
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.rel = "noopener";
        a.target = "_blank";
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte hämta PDF");
    } finally {
      setDownloading(null);
    }
  }

  // Statistik nollställd 2026-06-19. KPI:er visar 0 tills nya betalningar registreras
  // efter detta datum. Underliggande prenumerations- och faktura-data är oförändrade.
  const STATS_RESET_DATE = "2026-06-19T00:00:00Z";
  const resetTs = new Date(STATS_RESET_DATE).getTime();
  const activeAfterReset = (data ?? []).filter((s) => {
    if (s.status !== "active" && s.status !== "trialing") return false;
    // current_period_end is unix seconds; only count if started after reset
    if (!s.current_period_end) return false;
    // Approx: count if period_end is in the future AND likely started after reset
    return s.current_period_end * 1000 > resetTs + 1;
  }).length;
  // MRR exkl. moms (25 %). Projekt utan förväntad betalning inom 30 dagar
  // räknas bort: avslut markerad (cancel_at_period_end) eller nästa
  // periodslut ligger mer än 30 dagar fram i tiden.
  const in30d = Date.now() + 30 * 86_400_000;
  const mrr = (data ?? []).reduce((sum, s) => {
    if (s.status !== "active" && s.status !== "trialing") return sum;
    if (!s.amount) return sum;
    if (!s.current_period_end || s.current_period_end * 1000 <= resetTs) return sum;
    if (s.cancel_at_period_end) return sum;
    if (s.current_period_end * 1000 > in30d) return sum;
    const monthly = s.interval === "year" ? s.amount / 12 : s.amount;
    return sum + monthly / 1.25;
  }, 0);

  if (site === "entreprenadkoll") return <div className="space-y-5">
    <SiteFilter value={site} onChange={setSite} />
    <EkAccountsOverview />
  </div>;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">Betalningar</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Statistik nollställd {new Date(STATS_RESET_DATE).toLocaleDateString("sv-SE")}. KPI:er räknar prenumerationer aktiverade efter nollställningen.
          </p>
        </div>
        <SiteFilter value={site} onChange={setSite} />
        <span className="text-xs uppercase tracking-wider text-muted-foreground border border-border rounded px-2 py-0.5">
          Miljö: {env === "live" ? "Live" : "Test"}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Stat label="Aktiva prenumerationer (efter nollställning)" value={activeAfterReset} />
        <Stat label="MRR exkl. moms (efter nollställning)" value={fmtMoney(mrr, data?.[0]?.currency ?? "sek")} />
        <Stat label="Projekt med Stripe (totalt)" value={data?.length ?? 0} />
      </div>


      <CouponSettings />

      <div className="flex flex-wrap gap-2">
        {([
          { key: "active", label: `Aktiva (${subCounts.active})` },
          { key: "archived", label: `Arkiverade (${subCounts.archived})` },
          { key: "unpaid", label: `Obetalda (${subCounts.unpaid})` },
          { key: "all", label: `Visa alla (${subCounts.all})` },
        ] as { key: SubFilter; label: string }[]).map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setSubFilter(f.key)}
            className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
              subFilter === f.key
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border hover:text-foreground"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="border border-border rounded-md bg-card overflow-hidden">
        {isLoading ? (
          <p className="p-6 text-sm text-muted-foreground">Hämtar från Stripe…</p>
        ) : !data || data.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">Inga prenumerationer än.</p>
        ) : filteredSubs.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">Inga prenumerationer matchar filtret.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <SortTh label="Projekt" sortKey="project" sort={subSort} onSort={toggleSubSort} />
                  <SortTh label="Ägare" sortKey="owner" sort={subSort} onSort={toggleSubSort} />
                  <SortTh label="Status" sortKey="status" sort={subSort} onSort={toggleSubSort} />
                  <SortTh label="Belopp" sortKey="amount" sort={subSort} onSort={toggleSubSort} />
                  <SortTh label="Intervall" sortKey="interval" sort={subSort} onSort={toggleSubSort} />
                  <SortTh label="Nästa förnyelse" sortKey="renewal" sort={subSort} onSort={toggleSubSort} />
                  <SortTh label="Säges upp?" sortKey="cancel" sort={subSort} onSort={toggleSubSort} />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredSubs.map((s) => (
                  <tr key={s.project_id}>
                    <td className="px-4 py-2.5 font-medium"><span className="inline-flex items-center gap-2">{s.project_name}<SiteBadge value={(s as { site_brand?: string }).site_brand} /></span></td>
                    <td className="px-4 py-2.5 text-muted-foreground">{s.owner_email ?? "–"}</td>
                    <td className="px-4 py-2.5">{badge(s.status, s.trial_end)}</td>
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

      <div className="border border-border rounded-md bg-card overflow-hidden">
        {receiptsLoading ? (
          <p className="p-6 text-sm text-muted-foreground">Hämtar fakturor…</p>
        ) : !receipts || receipts.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">Inga fakturor sparade ännu.</p>
        ) : (
          <>
          <div className="p-4 border-b border-border space-y-2">
            <label htmlFor="receipt-customer" className="block text-sm font-medium">Visa betalningar från kund</label>
            <div className="flex flex-wrap items-center gap-2">
              <select
                id="receipt-customer"
                value={activeCustomer?.key ?? ""}
                onChange={(e) => setCustomerKey(e.target.value || null)}
                className="w-full sm:w-auto sm:min-w-[22rem] max-w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Alla kunder ({receipts.length} betalningar)</option>
                {customers.map((c) => (
                  <option key={c.key} value={c.key}>{c.label} ({c.count})</option>
                ))}
              </select>
              {activeCustomer && (
                <button
                  type="button"
                  onClick={() => setCustomerKey(null)}
                  className="h-10 px-3 rounded-md border border-border text-sm text-muted-foreground hover:text-foreground"
                >
                  Visa alla
                </button>
              )}
            </div>
            {activeCustomer && (
              <p className="text-sm text-muted-foreground">
                {shownReceipts.length} {shownReceipts.length === 1 ? "betalning" : "betalningar"} · Summa betalt:{" "}
                <span className="font-medium text-foreground">
                  {Object.entries(shownTotals).map(([cur, amt]) => fmtMoney(amt, cur)).join(" + ") || "–"}
                </span>
              </p>
            )}
            <p className="text-xs text-muted-foreground">Tips: tryck på kundens e-post i listan för att filtrera.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-2.5">Kvittonr</th>
                  <th className="text-left px-4 py-2.5">Datum</th>
                  <th className="text-left px-4 py-2.5">Projekt</th>
                  <th className="text-left px-4 py-2.5">Byggherre</th>
                  <th className="text-left px-4 py-2.5">Entreprenör</th>
                  <th className="text-left px-4 py-2.5">Kund</th>
                  <th className="text-left px-4 py-2.5">Belopp</th>
                  <th className="text-left px-4 py-2.5">Faktura-ID</th>
                  <th className="text-left px-4 py-2.5">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shownReceipts.map((receipt) => {
                  return (
                    <tr key={receipt.id}>
                      <td className="px-4 py-2.5 font-mono text-xs">{(receipt as any).receipt_number || "–"}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{new Date(receipt.created_at).toLocaleDateString("sv-SE")}</td>
                      <td className="px-4 py-2.5 font-medium"><span className="inline-flex items-center gap-2">{receipt.project_name || "–"}<SiteBadge value={(receipt as { site_brand?: string }).site_brand} /></span></td>
                      <td className="px-4 py-2.5 text-muted-foreground">{receipt.byggherre || "–"}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{receipt.huvudentreprenor || "–"}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {receipt.owner_email ? (
                          <button
                            type="button"
                            onClick={() => setCustomerKey(receiptCustomerKey(receipt))}
                            className="text-left text-primary hover:underline"
                            title="Visa bara denna kunds betalningar"
                          >
                            {receipt.owner_email}
                          </button>
                        ) : "–"}
                      </td>
                      <td className="px-4 py-2.5">{fmtMoney(receipt.amount, receipt.currency)}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">{receipt.stripe_invoice_id || "–"}</td>
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => downloadAppPdf(receipt.id)}
                          disabled={downloading === receipt.id}
                          className="inline-flex items-center gap-1 text-primary hover:underline disabled:opacity-60"
                        >
                          {downloading === receipt.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <FileText className="h-3.5 w-3.5" />
                          )}
                          Faktura
                        </button>
                      </td>
                    </tr>
                  );
                })}

              </tbody>
            </table>
          </div>
          </>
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
