import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, ChevronLeft, Clock, Loader2, TriangleAlert } from "lucide-react";
import {
  getRevenueJournal, listRevenueJournals, postRevenueJournal,
} from "@/lib/revenue-journal.functions";
import { getStripeEnvironment } from "@/lib/stripe";

const kr = (v: number) =>
  `${v.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kr`;

const dateSv = (v: string | null | undefined) =>
  v ? new Date(v).toLocaleDateString("sv-SE") : "–";

export function RevenueJournals() {
  const qc = useQueryClient();
  const fetchList = useServerFn(listRevenueJournals);
  const fetchJournal = useServerFn(getRevenueJournal);
  const post = useServerFn(postRevenueJournal);
  const [openMonth, setOpenMonth] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const environment = (() => {
    try { return getStripeEnvironment(); } catch { return "live" as const; }
  })();

  const listQ = useQuery({
    queryKey: ["revenue-journals"],
    queryFn: () => fetchList(),
  });

  const journalQ = useQuery({
    queryKey: ["revenue-journal", openMonth, environment],
    queryFn: () => fetchJournal({ data: { month: openMonth!, environment } }),
    enabled: !!openMonth,
  });

  async function bokfor() {
    if (!openMonth) return;
    setPosting(true);
    try {
      const res = await post({ data: { month: openMonth, environment } });
      toast.success(`Journalen bokförd som V${res.voucherNumber}`);
      await Promise.all([
        journalQ.refetch(),
        listQ.refetch(),
        qc.invalidateQueries({ queryKey: ["bookkeeping"] }),
        qc.invalidateQueries({ queryKey: ["bk-vouchers"] }),
        qc.invalidateQueries({ queryKey: ["bk-voucher-lines"] }),
      ]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Kunde inte bokföra journalen");
    } finally {
      setPosting(false);
    }
  }

  if (!openMonth) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Intäktsjournaler</CardTitle>
          <CardDescription>
            En journal per månad baserad på fakturor och Stripe-transaktioner. Granska innan du bokför.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {listQ.isLoading && (
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />Hämtar journaler…
            </p>
          )}
          {listQ.data?.length === 0 && (
            <p className="text-sm text-muted-foreground">Inga intäkter registrerade ännu.</p>
          )}
          {listQ.data?.map((j) => (
            <button
              key={j.month}
              type="button"
              onClick={() => setOpenMonth(j.month)}
              className="w-full rounded-lg border border-border p-3 text-left hover:bg-muted/60 transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{j.label}</span>
                {j.status === "posted" ? (
                  <Badge className="bg-green-600 hover:bg-green-600 gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />Bokförd{j.voucherNumber ? ` · V${j.voucherNumber}` : ""}
                  </Badge>
                ) : j.status === "ready" ? (
                  <Badge variant="secondary" className="gap-1">Klar att granska</Badge>
                ) : (
                  <Badge variant="outline" className="gap-1"><Clock className="h-3.5 w-3.5" />Pågående</Badge>
                )}
              </div>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                {j.invoiceCount} fakturor · brutto {kr(j.gross)} · netto {kr(j.net)}
                {j.status === "posted" && j.postedAt ? ` · bokförd ${dateSv(j.postedAt)}` : ""}
              </p>
            </button>
          ))}
        </CardContent>
      </Card>
    );
  }

  const d = journalQ.data;

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" className="gap-1 -ml-2" onClick={() => setOpenMonth(null)}>
        <ChevronLeft className="h-4 w-4" />Alla journaler
      </Button>

      {journalQ.isLoading || !d ? (
        <p className="text-sm text-muted-foreground flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />Hämtar underlag…
        </p>
      ) : (
        <>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex flex-wrap items-center gap-2">
                {d.label}
                {d.posted && (
                  <Badge className="bg-green-600 hover:bg-green-600 gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />Bokförd
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                {d.posted
                  ? `Verifikation: V${d.voucherNumber} · Bokföringsdatum: ${dateSv(d.postedAt)}`
                  : `Granskningsläge · verifikationsdatum ${d.voucherDate}`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-1.5 text-sm">
              <Line label="Underlag" value={`${d.totals.invoiceCount} fakturor`} />
              <Line label="Totalt fakturabelopp (brutto)" value={kr(d.totals.gross)} />
              <Line label="Moms" value={kr(d.totals.vat)} />
              <Line label="Netto" value={kr(d.totals.net)} />
              <Line label="Stripe-kostnader" value={kr(d.totals.stripeFees)} />
              <Line label="Insatt på Stripe" value={kr(d.totals.stripeNet)} strong />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Fakturor</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {d.invoices.length === 0 && (
                <p className="text-sm text-muted-foreground">Inga fakturor för månaden.</p>
              )}
              {d.invoices.map((i) => (
                <div key={i.receiptId} className="rounded-lg border border-border p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{i.receiptNumber ?? "Utan nummer"}</span>
                    <span className="tabular-nums font-medium">{kr(i.gross)}</span>
                  </div>
                  <p className="text-muted-foreground tabular-nums">
                    Moms {kr(i.vat)} · Netto {kr(i.net)} · Betald {dateSv(i.paidAt)}
                  </p>
                  <p className="text-xs text-muted-foreground break-all">
                    Stripe: {i.stripeReference ?? i.stripeInvoiceId ?? "saknas"}
                  </p>
                </div>
              ))}
              <div className="pt-1 space-y-1.5 text-sm border-t border-border">
                <Line label="Totalt brutto" value={kr(d.totals.gross)} strong />
                <Line label="Total moms" value={kr(d.totals.vat)} />
                <Line label="Totalt netto" value={kr(d.totals.net)} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Bokföring</CardTitle>
              <CardDescription>
                Stripe-underlag: {d.stripe.ok ? `${d.stripe.transactionCount} transaktioner` : `fel – ${d.stripe.error}`}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-muted-foreground">
                      <th className="py-1 pr-2 font-medium">Konto</th>
                      <th className="py-1 pr-2 text-right font-medium">Debet</th>
                      <th className="py-1 text-right font-medium">Kredit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.entryLines.map((l) => (
                      <tr key={`${l.account}-${l.label}`} className="border-t border-border">
                        <td className="py-1.5 pr-2">{l.account} {l.label}</td>
                        <td className="py-1.5 pr-2 text-right tabular-nums">{l.debit ? kr(l.debit) : ""}</td>
                        <td className="py-1.5 text-right tabular-nums">{l.credit ? kr(l.credit) : ""}</td>
                      </tr>
                    ))}
                    <tr className="border-t border-border font-semibold">
                      <td className="py-1.5 pr-2">Summa</td>
                      <td className="py-1.5 pr-2 text-right tabular-nums">{kr(d.totalDebit)}</td>
                      <td className="py-1.5 text-right tabular-nums">{kr(d.totalCredit)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p className={`text-sm font-medium ${d.balanced ? "text-green-600" : "text-destructive"}`}>
                {d.balanced ? "✓ Verifikationen balanserar" : "Verifikationen balanserar inte"}
              </p>

              {d.issues.length > 0 && (
                <ul className="space-y-1 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                  {d.issues.map((issue) => (
                    <li key={issue} className="flex gap-2">
                      <TriangleAlert className="h-4 w-4 shrink-0 mt-0.5" />{issue}
                    </li>
                  ))}
                </ul>
              )}

              {d.posted ? (
                <p className="text-sm font-medium text-green-600">
                  ✓ Bokförd · Verifikation: V{d.voucherNumber} · Bokföringsdatum: {dateSv(d.postedAt)}
                </p>
              ) : (
                <Button className="w-full" disabled={!d.canPost || posting} onClick={bokfor}>
                  {posting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  Bokför journal
                </Button>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className={`tabular-nums ${strong ? "font-semibold" : ""}`}>{value}</span>
    </div>
  );
}
