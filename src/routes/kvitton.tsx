import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { Receipt, Download, Loader2 } from "lucide-react";
import { getReceiptPdf } from "@/utils/receipt-pdf.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/kvitton")({
  head: () => ({ meta: [{ title: "Kvitton – Byggliggaren" }] }),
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
  return data;
}

function fmt(amount: number, currency: string) {
  return new Intl.NumberFormat("sv-SE", { style: "currency", currency: currency.toUpperCase() }).format(amount / 100);
}

function ReceiptsPage() {
  const { data: receipts, isLoading } = useQuery({ queryKey: ["receipts"], queryFn: fetchReceipts });

  return (
    <AppShell>
      <h1 className="text-2xl font-semibold mb-1 flex items-center gap-2">
        <Receipt className="h-6 w-6 text-muted-foreground" />
        Betalningshistorik
      </h1>
      <p className="text-sm text-muted-foreground mb-6">Kvitton genereras automatiskt när ett projekt aktiveras och vid varje månadsbetalning.</p>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Laddar…</p>
      ) : !receipts || receipts.length === 0 ? (
        <div className="border border-dashed border-border rounded-md p-12 text-center">
          <p className="text-muted-foreground">Inga kvitton än.</p>
          <p className="text-sm text-muted-foreground mt-1">Aktivera ett projekt för att se ditt första kvitto här.</p>
        </div>
      ) : (
        <div className="border border-border rounded-md bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Datum</th>
                <th className="px-4 py-2.5">Projekt</th>
                <th className="px-4 py-2.5">Period</th>
                <th className="px-4 py-2.5">Belopp</th>
                <th className="px-4 py-2.5 text-right">Kvitto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {receipts.map((r: any) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 text-muted-foreground">{new Date(r.created_at).toLocaleDateString("sv-SE")}</td>
                  <td className="px-4 py-3 font-medium">{r.project_name || "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {r.period_start && r.period_end
                      ? `${new Date(r.period_start).toLocaleDateString("sv-SE")} – ${new Date(r.period_end).toLocaleDateString("sv-SE")}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3 font-mono">{fmt(r.amount, r.currency)}</td>
                  <td className="px-4 py-3 text-right">
                    {r.stripe_hosted_invoice_url ? (
                      <a
                        href={r.stripe_hosted_invoice_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-primary hover:underline"
                      >
                        Visa <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AppShell>
  );
}
