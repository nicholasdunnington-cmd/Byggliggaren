import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Loader2, Mail, Printer, TriangleAlert } from "lucide-react";
import { getBokioBillingReport, sendBokioBillingEmail } from "@/lib/bokio-billing.functions";

const QUARTERS = [
  { value: "1", label: "Q1 · January - March" },
  { value: "2", label: "Q2 · April - June" },
  { value: "3", label: "Q3 · July - September" },
  { value: "4", label: "Q4 · October - December" },
];

const kr = (ore: number) =>
  `${(ore / 100).toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} kr`;

const dateSv = (v: string | null | undefined) =>
  v ? new Date(v).toLocaleDateString("sv-SE") : "–";

function defaultPeriod() {
  const now = new Date();
  const q = Math.floor(now.getUTCMonth() / 3) + 1;
  return q === 1
    ? { year: now.getUTCFullYear() - 1, quarter: 4 }
    : { year: now.getUTCFullYear(), quarter: q - 1 };
}

export function BokioBilling() {
  const initial = useMemo(defaultPeriod, []);
  const [year, setYear] = useState(initial.year);
  const [quarter, setQuarter] = useState(initial.quarter);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);

  const fetchReport = useServerFn(getBokioBillingReport);
  const sendEmail = useServerFn(sendBokioBillingEmail);

  const reportQ = useQuery({
    queryKey: ["bokio-billing", year, quarter],
    queryFn: () => fetchReport({ data: { year, quarter } }),
  });

  const years = useMemo(() => {
    const y = new Date().getUTCFullYear();
    return [y, y - 1, y - 2, y - 3];
  }, []);

  const r = reportQ.data;

  async function send() {
    if (!email.trim()) {
      toast.error("Fyll i Bokios e-postadress");
      return;
    }
    setSending(true);
    try {
      const res = await sendEmail({ data: { year, quarter, recipientEmail: email.trim() } });
      toast.success(`Underlaget skickat till ${res.recipient}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Kunde inte skicka underlaget");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bokio fakturering</CardTitle>
          <CardDescription>
            Kvartalskörning dag 1 efter kvartalets slut. Underlaget visar antal anslutna kunder,
            abonnemangsintäkt per månad och revenue share (20 % av nettointäkt exkl. moms).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <Label>År</Label>
              <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
                <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {years.map((y) => (
                    <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Kvartal</Label>
              <Select value={String(quarter)} onValueChange={(v) => setQuarter(Number(v))}>
                <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {QUARTERS.map((q) => (
                    <SelectItem key={q.value} value={q.value}>{q.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" onClick={() => reportQ.refetch()} disabled={reportQ.isFetching}>
              {reportQ.isFetching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Kör
            </Button>
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="mr-2 h-4 w-4" />Skriv ut / PDF
            </Button>
          </div>

          {r?.reminderActive && (
            <div className="flex items-start gap-2 rounded-md border border-accent/40 bg-accent/10 p-3 text-sm">
              <TriangleAlert className="mt-0.5 h-4 w-4 text-accent-foreground" />
              <span>
                Påminnelse: kvartalet {r.periodLabel} {r.year} är avslutat sedan {dateSv(r.runDate)}
                {" "}– skicka underlaget till Bokio.
              </span>
            </div>
          )}
          {r && !r.ended && (
            <p className="text-sm text-muted-foreground">
              Kvartalet är inte avslutat ännu – siffrorna är preliminära.
            </p>
          )}
        </CardContent>
      </Card>

      {reportQ.isLoading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />Hämtar underlag…
        </div>
      )}

      {r && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Bokio revenue share – {r.periodLabel} {r.year}
            </CardTitle>
            <CardDescription>Körningsdatum {dateSv(r.runDate)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-md border p-3">
                <div className="text-xs uppercase text-muted-foreground">Connected clients</div>
                <div className="text-xl font-semibold">{r.clientCount}</div>
              </div>
              <div className="rounded-md border p-3">
                <div className="text-xs uppercase text-muted-foreground">Subscription revenue</div>
                <div className="text-xl font-semibold">{kr(r.totals.grossOre)}</div>
                <div className="text-xs text-muted-foreground">
                  Netto exkl. moms {kr(r.totals.netOre)}
                </div>
              </div>
              <div className="rounded-md border p-3">
                <div className="text-xs uppercase text-muted-foreground">Revenue share 20 %</div>
                <div className="text-xl font-semibold">{kr(r.totals.shareOre)}</div>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold">Total subscription revenue per month</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                      <th className="py-2 pr-3">Month</th>
                      <th className="py-2 pr-3">Invoices</th>
                      <th className="py-2 pr-3">Revenue</th>
                      <th className="py-2 pr-3">Net excl. VAT</th>
                      <th className="py-2">Revenue share 20 %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.months.map((m) => (
                      <tr key={m.key} className="border-b">
                        <td className="py-2 pr-3">{m.label}</td>
                        <td className="py-2 pr-3">{m.invoiceCount}</td>
                        <td className="py-2 pr-3">{kr(m.grossOre)}</td>
                        <td className="py-2 pr-3">{kr(m.netOre)}</td>
                        <td className="py-2">{kr(m.shareOre)}</td>
                      </tr>
                    ))}
                    <tr className="font-semibold">
                      <td className="py-2 pr-3">Total</td>
                      <td className="py-2 pr-3">{r.totals.invoiceCount}</td>
                      <td className="py-2 pr-3">{kr(r.totals.grossOre)}</td>
                      <td className="py-2 pr-3">{kr(r.totals.netOre)}</td>
                      <td className="py-2">{kr(r.totals.shareOre)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold">Connected clients to Bokio</h3>
              {r.clients.length === 0 ? (
                <p className="text-sm text-muted-foreground">Inga anslutna kunder i perioden.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                        <th className="py-2 pr-3">Client</th>
                        <th className="py-2 pr-3">Connected</th>
                        <th className="py-2 pr-3">Revenue</th>
                        <th className="py-2 pr-3">Net excl. VAT</th>
                        <th className="py-2">Share 20 %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.clients.map((c) => (
                        <tr key={c.email + c.connectedAt} className="border-b">
                          <td className="py-2 pr-3">{c.email}</td>
                          <td className="py-2 pr-3">{dateSv(c.connectedAt)}</td>
                          <td className="py-2 pr-3">{kr(c.grossOre)}</td>
                          <td className="py-2 pr-3">{kr(c.netOre)}</td>
                          <td className="py-2">{kr(c.shareOre)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-md border bg-muted/40 p-3 text-sm">
              As per the agreement between Bokio and Valverick, we kindly ask you to invoice for
              the period <strong>{r.periodLabel} {r.year}</strong>, amounting to{" "}
              <strong>{kr(r.totals.shareOre)}</strong>.
            </div>

            <div className="space-y-2 border-t pt-4">
              <Label htmlFor="bokio-email">Skicka underlaget till Bokio</Label>
              <div className="flex flex-wrap gap-2">
                <Input
                  id="bokio-email"
                  type="email"
                  placeholder="faktura@bokio.se"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="max-w-xs"
                />
                <Button onClick={send} disabled={sending}>
                  {sending
                    ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    : <Mail className="mr-2 h-4 w-4" />}
                  Skicka e-post
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Ingen bokföring sker – underlaget skickas endast som e-post.
              </p>
              <Badge variant="secondary">Period: {r.periodLabel}</Badge>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
