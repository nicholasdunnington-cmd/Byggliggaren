import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link2, Clock, FileText, Unlink } from "lucide-react";
import fortnoxLogo from "@/assets/fortnox-logo.jpg.asset.json";
import {
  getFortnoxStatus,
  startFortnoxConnect,
  disconnectFortnox,
  getProjectHours,
  listFortnoxEmployees,
  listFortnoxCustomers,
  exportTimeToFortnox,
  exportInvoicesToFortnox,
} from "@/lib/fortnox.functions";

export const Route = createFileRoute("/projects/$id/fortnox")({
  component: FortnoxPage,
});

function monthStart() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function companyKey(name: string, orgNr: string | null) {
  return orgNr?.trim() || name.trim().toLowerCase();
}

function FortnoxPage() {
  const { id } = useParams({ from: "/projects/$id/fortnox" });
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(today());
  const [mode, setMode] = useState<"time" | "invoice">("time");
  const [empMap, setEmpMap] = useState<Record<string, string>>({});
  const [custMap, setCustMap] = useState<Record<string, string>>({});
  const [hourlyRate, setHourlyRate] = useState("650");
  const [articleNumber, setArticleNumber] = useState("");

  const status = useServerFn(getFortnoxStatus);
  const connect = useServerFn(startFortnoxConnect);
  const disconnectFn = useServerFn(disconnectFortnox);
  const hoursFn = useServerFn(getProjectHours);
  const employeesFn = useServerFn(listFortnoxEmployees);
  const customersFn = useServerFn(listFortnoxCustomers);
  const timeExport = useServerFn(exportTimeToFortnox);
  const invoiceExport = useServerFn(exportInvoicesToFortnox);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("fortnox");
    if (p === "ok") toast.success("Fortnox är nu kopplat.");
    else if (p === "denied") toast.error("Kopplingen till Fortnox avbröts.");
    else if (p) toast.error("Kopplingen till Fortnox misslyckades. Försök igen.");
  }, []);

  const statusQ = useQuery({ queryKey: ["fortnox-status"], queryFn: () => status({}) });
  const connected = !!statusQ.data?.connected;

  const hoursQ = useQuery({
    queryKey: ["fortnox-hours", id, from, to],
    queryFn: () => hoursFn({ data: { projectId: id, from, to } }),
  });

  const fnEmployeesQ = useQuery({
    queryKey: ["fortnox-employees"],
    queryFn: () => employeesFn({}),
    enabled: connected && mode === "time",
    retry: false,
  });
  const fnCustomersQ = useQuery({
    queryKey: ["fortnox-customers"],
    queryFn: () => customersFn({}),
    enabled: connected && mode === "invoice",
    retry: false,
  });

  // Förifyll matchning automatiskt (personnummer resp. org.nr)
  useEffect(() => {
    const list = fnEmployeesQ.data;
    const rows = hoursQ.data?.employees;
    if (!list || !rows) return;
    setEmpMap((prev) => {
      const next = { ...prev };
      for (const r of rows) {
        if (next[r.employee_id]) continue;
        const digits = (s: string) => s.replace(/\D/g, "").slice(-10);
        const match = r.personal_number
          ? list.find((e) => e.personalNumber && digits(e.personalNumber) === digits(r.personal_number!))
          : undefined;
        if (match) next[r.employee_id] = match.id;
      }
      return next;
    });
  }, [fnEmployeesQ.data, hoursQ.data]);

  useEffect(() => {
    const list = fnCustomersQ.data;
    const rows = hoursQ.data?.companies;
    if (!list || !rows) return;
    setCustMap((prev) => {
      const next = { ...prev };
      for (const c of rows) {
        const key = companyKey(c.company_name, c.company_org_nr);
        if (next[key]) continue;
        const digits = (s: string) => s.replace(/\D/g, "");
        const match = c.company_org_nr
          ? list.find((x) => x.orgNr && digits(x.orgNr) === digits(c.company_org_nr!))
          : list.find((x) => x.name.trim().toLowerCase() === c.company_name.trim().toLowerCase());
        if (match) next[key] = match.customerNumber;
      }
      return next;
    });
  }, [fnCustomersQ.data, hoursQ.data]);

  const connectMut = useMutation({
    mutationFn: () => connect({ data: { projectId: id } }),
    onSuccess: (res) => {
      window.location.href = res.url;
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const disconnectMut = useMutation({
    mutationFn: () => disconnectFn({}),
    onSuccess: () => {
      toast.success("Fortnox är bortkopplat.");
      statusQ.refetch();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const sendMut = useMutation({
    mutationFn: async () => {
      if (mode === "time") {
        return timeExport({ data: { projectId: id, from, to, mapping: empMap } });
      }
      return invoiceExport({
        data: {
          projectId: id,
          from,
          to,
          mapping: custMap,
          hourlyRate: Number(hourlyRate.replace(",", ".")) || 0,
          ...(articleNumber.trim() ? { articleNumber: articleNumber.trim() } : {}),
        },
      });
    },
    onSuccess: (res: any) => {
      const errs: string[] = res.errors ?? [];
      if (mode === "time") toast.success(`${res.sent} tidrader skickade till Fortnox.`);
      else toast.success(`${res.created?.length ?? 0} fakturautkast skapade i Fortnox.`);
      if (res.skipped?.length) toast.warning(`Hoppade över (saknar matchning): ${res.skipped.join(", ")}`);
      if (errs.length) toast.error(errs[0]);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const totals = useMemo(() => hoursQ.data?.total ?? 0, [hoursQ.data]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Integrationspartners</h2>
        <p className="text-sm text-muted-foreground">
          Koppla Byggliggaren till systemen du redan använder. Vi har färdiga integrationer mot både Fortnox och Bokio.
        </p>
      </div>

      <div className="border border-border rounded-md bg-card p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <img
            src={fortnoxLogo.url}
            alt="Fortnox logotyp"
            className="h-8 w-auto rounded-sm bg-background"
            loading="lazy"
          />
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-surface text-muted-foreground">
            Integrationspartner
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold">Vad du kan göra</h3>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Skicka arbetade timmar som tidrapportering (löneunderlag).</li>
              <li>• Skapa fakturaunderlag per företag med ditt eget timpris.</li>
              <li>• Timmarna räknas automatiskt från in- och utcheckningar.</li>
            </ul>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold">Så gör du</h3>
            <ol className="text-sm text-muted-foreground space-y-1">
              <li>1. Klicka på <strong>Koppla Fortnox</strong> och logga in med ditt Fortnox-konto.</li>
              <li>2. Välj period och om du vill skicka tider eller fakturaunderlag.</li>
              <li>3. Kontrollera matchningen av personer/kunder – den fylls i automatiskt.</li>
              <li>4. Klicka på skicka-knappen längst ner. Klart.</li>
            </ol>
          </div>
        </div>
      </div>


      <div className="border border-border rounded-md bg-card p-4 flex flex-wrap items-center gap-3">
        <span className={`text-sm font-medium ${connected ? "text-success" : "text-muted-foreground"}`}>
          {statusQ.isLoading ? "Kontrollerar koppling…" : connected ? "Fortnox är kopplat" : "Fortnox är inte kopplat"}
        </span>
        <div className="ml-auto flex gap-2">
          {connected ? (
            <Button variant="outline" size="sm" onClick={() => disconnectMut.mutate()} disabled={disconnectMut.isPending}>
              <Unlink className="h-4 w-4 mr-1.5" />
              Koppla bort
            </Button>
          ) : (
            <CtaPill size="sm" onClick={() => connectMut.mutate()} disabled={connectMut.isPending}>
              <Link2 className="h-4 w-4 mr-1.5" />
              {connectMut.isPending ? "Öppnar Fortnox…" : "Koppla Fortnox"}
            </CtaPill>
          )}
        </div>
      </div>

      <div className="border border-border rounded-md bg-card p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="from">Från</Label>
            <Input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="to">Till</Label>
            <Input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mode">Skicka som</Label>
            <Select value={mode} onValueChange={(v) => setMode(v as "time" | "invoice")}>
              <SelectTrigger id="mode"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="time">Tidrapportering (löneunderlag)</SelectItem>
                <SelectItem value="invoice">Fakturaunderlag per företag</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Totalt {totals.toFixed(2).replace(".", ",")} timmar i perioden. Endast avslutade pass (in + ut) räknas.
        </p>

        {mode === "invoice" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="rate">Timpris (kr, exkl. moms)</Label>
              <Input id="rate" inputMode="decimal" value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="art">Artikelnummer i Fortnox (valfritt)</Label>
              <Input id="art" value={articleNumber} onChange={(e) => setArticleNumber(e.target.value)} placeholder="t.ex. 100" />
            </div>
          </div>
        )}
      </div>

      {hoursQ.isLoading ? (
        <p className="text-sm text-muted-foreground">Räknar timmar…</p>
      ) : (hoursQ.data?.employees.length ?? 0) === 0 ? (
        <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-8 text-center">
          Inga avslutade arbetspass i perioden.
        </p>
      ) : mode === "time" ? (
        <div className="border border-border rounded-md bg-card overflow-x-auto">
          <table className="w-full text-sm min-w-[520px]">
            <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Person</th>
                <th className="px-4 py-2.5">Företag</th>
                <th className="px-4 py-2.5">Timmar</th>
                <th className="px-4 py-2.5">Anställd i Fortnox</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {hoursQ.data!.employees.map((e) => (
                <tr key={e.employee_id}>
                  <td className="px-4 py-2.5">{e.name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{e.company_name}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{e.total.toFixed(2).replace(".", ",")}</td>
                  <td className="px-4 py-2.5">
                    <Select
                      value={empMap[e.employee_id] ?? ""}
                      onValueChange={(v) => setEmpMap((m) => ({ ...m, [e.employee_id]: v }))}
                      disabled={!connected}
                    >
                      <SelectTrigger className="h-9 min-w-[160px]">
                        <SelectValue placeholder={connected ? "Välj anställd" : "Koppla Fortnox först"} />
                      </SelectTrigger>
                      <SelectContent>
                        {(fnEmployeesQ.data ?? []).map((f) => (
                          <SelectItem key={f.id} value={f.id}>{f.name || f.id}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="border border-border rounded-md bg-card overflow-x-auto">
          <table className="w-full text-sm min-w-[520px]">
            <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Företag</th>
                <th className="px-4 py-2.5">Org.nr</th>
                <th className="px-4 py-2.5">Timmar</th>
                <th className="px-4 py-2.5">Kund i Fortnox</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {hoursQ.data!.companies.map((c) => {
                const key = companyKey(c.company_name, c.company_org_nr);
                return (
                  <tr key={key}>
                    <td className="px-4 py-2.5">{c.company_name}</td>
                    <td className="px-4 py-2.5 text-muted-foreground font-mono text-xs">{c.company_org_nr ?? "–"}</td>
                    <td className="px-4 py-2.5 font-mono text-xs">{c.total.toFixed(2).replace(".", ",")}</td>
                    <td className="px-4 py-2.5">
                      <Select
                        value={custMap[key] ?? ""}
                        onValueChange={(v) => setCustMap((m) => ({ ...m, [key]: v }))}
                        disabled={!connected}
                      >
                        <SelectTrigger className="h-9 min-w-[160px]">
                          <SelectValue placeholder={connected ? "Välj kund" : "Koppla Fortnox först"} />
                        </SelectTrigger>
                        <SelectContent>
                          {(fnCustomersQ.data ?? []).map((f) => (
                            <SelectItem key={f.customerNumber} value={f.customerNumber}>
                              {f.name} ({f.customerNumber})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-end">
        <CtaPill
          onClick={() => sendMut.mutate()}
          disabled={!connected || sendMut.isPending || (hoursQ.data?.employees.length ?? 0) === 0}
        >
          {mode === "time" ? <Clock className="h-4 w-4 mr-1.5" /> : <FileText className="h-4 w-4 mr-1.5" />}
          {sendMut.isPending ? "Skickar…" : mode === "time" ? "Skicka tider till Fortnox" : "Skapa fakturaunderlag"}
        </CtaPill>
      </div>
    </div>
  );
}
