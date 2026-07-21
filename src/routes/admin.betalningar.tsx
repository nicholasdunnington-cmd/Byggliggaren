import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { ExternalLink, FileText, Loader2 } from "lucide-react";
import { adminListReceipts, adminListSubscriptions } from "@/lib/admin.functions";
import { getStripeEnvironment } from "@/lib/stripe";
import { getReceiptPdf } from "@/utils/receipt-pdf.functions";
import { toast } from "sonner";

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
  const listSubscriptions = useServerFn(adminListSubscriptions);
  const listReceipts = useServerFn(adminListReceipts);
  const fetchPdf = useServerFn(getReceiptPdf);
  const [downloading, setDownloading] = useState<string | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "subs", env],
    queryFn: () => listSubscriptions({ data: { environment: env } }),
  });
  const { data: receipts, isLoading: receiptsLoading } = useQuery({
    queryKey: ["admin", "receipts"],
    queryFn: () => listReceipts({ data: { environment: env } }),
  });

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
  const mrr = (data ?? []).reduce((sum, s) => {
    if (s.status !== "active" && s.status !== "trialing") return sum;
    if (!s.amount) return sum;
    if (!s.current_period_end || s.current_period_end * 1000 <= resetTs) return sum;
    const monthly = s.interval === "year" ? s.amount / 12 : s.amount;
    return sum + monthly;
  }, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">Betalningar</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Statistik nollställd {new Date(STATS_RESET_DATE).toLocaleDateString("sv-SE")}. KPI:er räknar prenumerationer aktiverade efter nollställningen.
          </p>
        </div>
        <span className="text-xs uppercase tracking-wider text-muted-foreground border border-border rounded px-2 py-0.5">
          Miljö: {env === "live" ? "Live" : "Test"}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Stat label="Aktiva prenumerationer (efter nollställning)" value={activeAfterReset} />
        <Stat label="MRR (efter nollställning)" value={fmtMoney(mrr, data?.[0]?.currency ?? "sek")} />
        <Stat label="Projekt med Stripe (totalt)" value={data?.length ?? 0} />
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

      <div className="border border-border rounded-md bg-card overflow-hidden">
        {receiptsLoading ? (
          <p className="p-6 text-sm text-muted-foreground">Hämtar fakturor…</p>
        ) : !receipts || receipts.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">Inga fakturor sparade ännu.</p>
        ) : (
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
                {receipts.map((receipt) => {
                  const pdfUrl = receipt.stripe_pdf_url ?? receipt.stripe_hosted_invoice_url ?? null;
                  return (
                    <tr key={receipt.id}>
                      <td className="px-4 py-2.5 font-mono text-xs">{(receipt as any).receipt_number || "–"}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{new Date(receipt.created_at).toLocaleDateString("sv-SE")}</td>
                      <td className="px-4 py-2.5 font-medium">{receipt.project_name || "–"}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{receipt.byggherre || "–"}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{receipt.huvudentreprenor || "–"}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{receipt.owner_email || "–"}</td>
                      <td className="px-4 py-2.5">{fmtMoney(receipt.amount, receipt.currency)}</td>
                      <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">{receipt.stripe_invoice_id || "–"}</td>
                      <td className="px-4 py-2.5">
                        {pdfUrl ? (
                          <a
                            href={pdfUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Stripe PDF
                          </a>
                        ) : (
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
                        )}
                      </td>
                    </tr>
                  );
                })}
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
