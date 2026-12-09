import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { Receipt, Download, Loader2 } from "lucide-react";
import { getReceiptPdf } from "@/utils/receipt-pdf.functions";
import { toast } from "sonner";
import { getSiteBrand } from "@/lib/site-brand";
import { useAppMode } from "@/lib/app-mode";
import { appWebManagedText } from "@/lib/app-identity";

export const Route = createFileRoute("/kvitton")({
  // Sessionen finns bara i webbläsaren; kontrollen på servern skickade alltid via inloggningssidan.
  ssr: false,
  head: () => {
    const title = getSiteBrand() === "personalloggen" ? "Kvitton – Restaurangboken" : getSiteBrand() === "pizza" ? "Kvitton – Pizzaregistret" : "Kvitton – Byggliggaren";
    const description = "Dina sparade kvitton och fakturor för projekt och verksamheter.";
    return { meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] };
  },
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login" });
  },
  component: ReceiptsPage,
});

async function fetchReceipts() {
  const { data, error } = await supabase
    .from("receipts")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  // Visa bara kvitton för den här sajtens projekt (Byggliggaren, Pizzaregistret, restaurangboken.se).
  const brand = getSiteBrand();
  const { data: own } = await supabase.from("projects").select("id").eq("site_brand", brand);
  const ids = new Set((own ?? []).map((p) => p.id));
  return (data ?? []).filter((r) => {
    const pid = (r as { project_id?: string | null }).project_id;
    return pid ? ids.has(pid) : brand === "byggliggaren";
  });
}

function fmt(amount: number, currency: string) {
  return new Intl.NumberFormat("sv-SE", { style: "currency", currency: currency.toUpperCase() }).format(amount / 100);
}

function ReceiptDownloadButton({
  receiptId,
  downloading,
  onDownload,
}: {
  receiptId: string;
  downloading: string | null;
  onDownload: (id: string) => void;
}) {
  return (
    <button
      onClick={() => onDownload(receiptId)}
      disabled={downloading === receiptId}
      className="inline-flex items-center gap-1 text-primary hover:underline disabled:opacity-60"
    >
      {downloading === receiptId ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Download className="h-3.5 w-3.5" />
      )}
      Faktura
    </button>
  );
}

function ReceiptsPage() {
  const mode = useAppMode();
  const { data: receipts, isLoading } = useQuery({ queryKey: ["receipts"], queryFn: fetchReceipts, enabled: mode.ready && !mode.native });
  const fetchPdf = useServerFn(getReceiptPdf);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [isPizza] = useState(() => getSiteBrand() !== "byggliggaren");

  async function download(id: string) {
    if (mode.native || !mode.ready) return;
    setDownloading(id);
    try {
      const { base64, filename } = await fetchPdf({ data: { receiptId: id } });
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      // Open in new tab — reliable inside iframes and on mobile Safari
      const win = window.open(url, "_blank");
      if (!win) {
        // Popup blocked — fall back to a hidden anchor download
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
      toast.error(e?.message ?? "Kunde inte hämta kvittot");
    } finally {
      setDownloading(null);
    }
  }


  if (!mode.ready) return <AppShell><p className="text-sm text-muted-foreground">Laddar…</p></AppShell>;
  if (mode.native) return <AppShell><h1 className="text-xl font-semibold">Kvitton</h1><p className="mt-3 max-w-md text-sm text-muted-foreground">{appWebManagedText(getSiteBrand())}</p></AppShell>;

  return (
    <AppShell>
      <h1 className="text-2xl font-semibold mb-1 flex items-center gap-2">
        <Receipt className="h-6 w-6 text-muted-foreground" />
        Betalningshistorik
      </h1>
      <p className="text-sm text-muted-foreground mb-6">{isPizza ? "Kvitton genereras automatiskt när en verksamhet aktiveras och vid varje månadsbetalning." : "Kvitton genereras automatiskt när ett projekt aktiveras och vid varje månadsbetalning."}</p>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Laddar…</p>
      ) : !receipts || receipts.length === 0 ? (
        <div className="border border-dashed border-border rounded-md p-12 text-center">
          <p className="text-muted-foreground">Inga kvitton än.</p>
          <p className="text-sm text-muted-foreground mt-1">{isPizza ? "Aktivera en verksamhet för att se ditt första kvitto här." : "Aktivera ett projekt för att se ditt första kvitto här."}</p>
        </div>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {receipts.map((r: any) => (
              <article key={r.id} className="rounded-md border border-border bg-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium">{r.project_name || "—"}</p>
                    <p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString("sv-SE")} · {r.receipt_number || "—"}</p>
                  </div>
                  <p className="font-mono text-sm">{fmt(r.amount, r.currency)}</p>
                </div>

                <div className="space-y-1">
                  <p className="text-xs uppercase text-muted-foreground">Period</p>
                  <p className="text-sm text-muted-foreground">
                    {r.period_start && r.period_end
                      ? `${new Date(r.period_start).toLocaleDateString("sv-SE")} – ${new Date(r.period_end).toLocaleDateString("sv-SE")}`
                      : "—"}
                  </p>
                </div>

                <div className="flex justify-end">
                  <ReceiptDownloadButton receiptId={r.id} downloading={downloading} onDownload={download} />
                </div>
              </article>
            ))}
          </div>

          <div className="hidden md:block border border-border rounded-md bg-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Kvittonr</th>
                  <th className="px-4 py-2.5">Datum</th>
                  <th className="px-4 py-2.5">{isPizza ? "Verksamhet" : "Projekt"}</th>
                  <th className="px-4 py-2.5">Period</th>
                  <th className="px-4 py-2.5">Belopp (inkl. moms)</th>
                  <th className="px-4 py-2.5 text-right">Faktura</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {receipts.map((r: any) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-mono text-xs">{r.receipt_number || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{new Date(r.created_at).toLocaleDateString("sv-SE")}</td>
                    <td className="px-4 py-3 font-medium">{r.project_name || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {r.period_start && r.period_end
                        ? `${new Date(r.period_start).toLocaleDateString("sv-SE")} – ${new Date(r.period_end).toLocaleDateString("sv-SE")}`
                        : "—"}
                    </td>
                    <td className="px-4 py-3 font-mono">{fmt(r.amount, r.currency)}</td>
                    <td className="px-4 py-3 text-right">
                      <ReceiptDownloadButton receiptId={r.id} downloading={downloading} onDownload={download} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AppShell>
  );
}
