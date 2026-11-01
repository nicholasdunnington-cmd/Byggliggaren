import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from "recharts";
import { getMonthlyFinance } from "@/lib/monthly-finance.functions";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

const money = (value: number) => `${value.toLocaleString("sv-SE", { maximumFractionDigits: 2 })} kr`;

export function MonthlyFinance() {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const fetchFinance = useServerFn(getMonthlyFinance);
  const { data, isPending, error, refetch } = useQuery({ queryKey: ["admin", "monthly-finance", year], queryFn: () => fetchFinance({ data: { year } }), staleTime: 60_000 });
  const totals = data?.months.reduce((sum, row) => ({ revenue: sum.revenue + row.revenue, costs: sum.costs + row.costs, result: sum.result + row.result }), { revenue: 0, costs: 0, result: 0 });
  const hasEntries = data?.months.some(row => row.entries > 0);
  return <section aria-labelledby="monthly-finance-heading" className="space-y-4 border-b border-border pb-6">
    <div className="flex items-center justify-between gap-3 flex-wrap">
      <div><h2 id="monthly-finance-heading" className="text-lg font-semibold">Ekonomi per månad</h2><p className="text-xs text-muted-foreground">Gemensam bokföring · alla sajter · SEK exkl. moms</p></div>
      <div className="flex items-center gap-2">
        <Button size="icon" variant="outline" disabled={year <= 2000} aria-label="Föregående år" title="Föregående år" onClick={() => setYear(y => y - 1)}><ChevronLeft className="size-4" /></Button>
        <span className="w-12 text-center text-sm font-medium">{year}</span>
        <Button size="icon" variant="outline" disabled={year >= 2100} aria-label="Nästa år" title="Nästa år" onClick={() => setYear(y => y + 1)}><ChevronRight className="size-4" /></Button>
      </div>
    </div>
    {isPending ? <p className="text-sm text-muted-foreground">Hämtar bokföringen…</p> : error ? <div role="alert" className="flex gap-3 items-center"><p className="text-sm text-destructive">Ekonomin kunde inte hämtas.</p><Button variant="outline" size="sm" onClick={() => refetch()}>Försök igen</Button></div> : <>
      <div className="grid grid-cols-3 gap-3">
        {([{ label: "Intäkter", value: totals?.revenue, color: "text-success" }, { label: "Kostnader", value: totals?.costs, color: "text-destructive" }, { label: "Rörelseresultat", value: totals?.result, color: "text-primary" }]).map(item => <div key={item.label} className="min-w-0"><p className="text-xs text-muted-foreground break-words">{item.label}</p><p className={`text-sm sm:text-xl font-semibold break-words ${item.color}`}>{money(item.value ?? 0)}</p></div>)}
      </div>
      {!hasEntries && <p className="text-sm text-muted-foreground">Inga bokförda rörelseposter för {year}.</p>}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 bg-success" />Intäkter</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 bg-destructive" />Kostnader</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 bg-primary" />Rörelseresultat</span>
      </div>
      <div className="overflow-x-auto"><div className="h-64 min-w-[640px]" role="img" aria-label={`Månadsstaplar för bokförda intäkter, kostnader och rörelseresultat ${year}`}>
        <ResponsiveContainer width="100%" height="100%"><BarChart data={data?.months} margin={{ top: 8, right: 8, bottom: 0, left: 4 }} accessibilityLayer>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis dataKey="label" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} interval={0} />
          <YAxis width={65} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={v => Number(v).toLocaleString("sv-SE", { notation: "compact" })} />
          <ReferenceLine y={0} stroke="var(--border)" />
          <Tooltip formatter={(value: number) => money(value)} labelFormatter={label => `${label} ${year}`} contentStyle={{ background: "var(--popover)", borderColor: "var(--border)", color: "var(--popover-foreground)" }} cursor={{ fill: "var(--muted)" }} />
          <Bar dataKey="revenue" name="Intäkter" fill="var(--success)" maxBarSize={18} isAnimationActive={false} />
          <Bar dataKey="costs" name="Kostnader" fill="var(--destructive)" maxBarSize={18} isAnimationActive={false} />
          <Bar dataKey="result" name="Rörelseresultat" fill="var(--primary)" maxBarSize={18} isAnimationActive={false} />
        </BarChart></ResponsiveContainer>
      </div></div>
      <p className="text-xs text-muted-foreground">Bokfört underlag efter verifikationsdatum. Rörelseresultat före finansiella poster, bokslutsdispositioner och skatt (BAS 3–7). Ej bokförda betalningar och kostnader ingår inte; innevarande månad är pågående.</p>
    </>}
  </section>;
}