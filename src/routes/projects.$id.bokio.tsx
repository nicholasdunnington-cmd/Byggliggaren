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
import { Link2, FileText, BookText, Unlink } from "lucide-react";
import {
  getBokioStatus,
  startBokioConnect,
  disconnectBokio,
  getProjectHoursBokio,
  listBokioCustomers,
  exportInvoicesToBokio,
  exportJournalToBokio,
  listBokioExports,
} from "@/lib/bokio.functions";

export const Route = createFileRoute("/projects/$id/bokio")({
  component: BokioPage,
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

function BokioPage() {
  const { id } = useParams({ from: "/projects/$id/bokio" });
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(today());
  const [mode, setMode] = useState<"invoice" | "journal">("invoice");
  const [custMap, setCustMap] = useState<Record<string, string>>({});
  const [hourlyRate, setHourlyRate] = useState("650");

  const status = useServerFn(getBokioStatus);
  const connect = useServerFn(startBokioConnect);
  const disconnectFn = useServerFn(disconnectBokio);
  const hoursFn = useServerFn(getProjectHoursBokio);
  const customersFn = useServerFn(listBokioCustomers);
  const invoiceExport = useServerFn(exportInvoicesToBokio);
  const journalExport = useServerFn(exportJournalToBokio);
  const exportsFn = useServerFn(listBokioExports);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("bokio");
    if (p === "ok") toast.success("Bokio är nu kopplat.");
    else if (p === "denied") toast.error("Kopplingen till Bokio avbröts.");
    else if (p) toast.error("Kopplingen till Bokio misslyckades. Försök igen.");
  }, []);

  const statusQ = useQuery({ queryKey: ["bokio-status"], queryFn: () => status({}) });
  const connected = !!statusQ.data?.connected;

  const hoursQ = useQuery({
    queryKey: ["bokio-hours", id, from, to],
    queryFn: () => hoursFn({ data: { projectId: id, from, to } }),
  });

  const customersQ = useQuery({
    queryKey: ["bokio-customers"],
    queryFn: () => customersFn({}),
    enabled: connected,
    retry: false,
  });

  const exportsQ = useQuery({
    queryKey: ["bokio-exports", id],
    queryFn: () => exportsFn({ data: { projectId: id } }),
    enabled: connected,
  });

  // Förifyll matchning mot Bokio-kunder (org.nr först, annars namn)
  useEffect(() => {
    const list = customersQ.data;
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
        if (match) next[key] = match.id;
      }
      return next;
    });
  }, [customersQ.data, hoursQ.data]);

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
      toast.success("Bokio är bortkopplat.");
      statusQ.refetch();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const sendMut = useMutation({
    mutationFn: async () => {
      const mapping = custMap;
      if (mode === "invoice") {
        return invoiceExport({
          data: { projectId: id, from, to, mapping, hourlyRate: Number(hourlyRate.replace(",", ".")) || 0 },
        });
      }
      return journalExport({ data: { projectId: id, from, to, mapping } });
    },
    onSuccess: (res: any) => {
      const errs: string[] = res.errors ?? [];
      toast.success(`${res.created?.length ?? 0} ${mode === "invoice" ? "fakturautkast" : "verifikat"} skapade i Bokio.`);
      if (res.skipped?.length) toast.warning(`Hoppade över (saknar matchning): ${res.skipped.join(", ")}`);
      if (errs.length) toast.error(errs[0]);
      exportsQ.refetch();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const totals = useMemo(() => hoursQ.data?.total ?? 0, [hoursQ.data]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Integrationspartners</h2>
        <p className="text-sm text-muted-foreground">
          Koppla Byggliggaren till Bokio och skicka arbetade timmar som fakturautkast eller journalverifikat –
          räknat automatiskt från in- och utcheckningar.
        </p>
      </div>

      <div className="border border-border rounded-md bg-card p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold">Bokio</span>
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-surface text-muted-foreground">
            Integrationspartner
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold">Vad du kan göra</h3>
            <ul className="text-sm text-muted-foreground space-y-1">
              <li>• Skapa fakturautkast per företag med ditt eget timpris.</li>
              <li>• Skicka arbetade timmar som journalverifikat (löne-/bokföringsunderlag).</li>
              <li>• Timmarna räknas automatiskt från in- och utcheckningar.</li>
            </ul>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold">Så gör du</h3>
            <ol className="text-sm text-muted-foreground space-y-1">
              <li>1. Klicka på <strong>Koppla Bokio</strong> och logga in med ditt Bokio-konto.</li>
              <li>2. Välj period och om du vill skicka fakturautkast eller journalunderlag.</li>
              <li>3. Kontrollera matchningen av kunder – den fylls i automatiskt via org.nr.</li>
              <li>4. Klicka på skicka-knappen längst ner. Klart.</li>
            </ol>
          </div>
        </div>
      </div>

      <div className="border border-border rounded-md bg-card p-4 flex flex-wrap items-center gap-3">
        <span className={`text-sm font-medium ${connected ? "text-success" : "text-muted-foreground"}`}>
          {statusQ.isLoading ? "Kontrollerar koppling…" : connected ? "Bokio är kopplat" : "Bokio är inte kopplat"}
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
              {connectMut.isPending ? "Öppnar Bokio…" : "Koppla Bokio"}
            </CtaPill>
          )}
        </div>
      </div>

      <div className="border border-border rounded-md bg-card p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="b-from">Från</Label>
            <Input id="b-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="b-to">Till</Label>
            <Input id="b-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="b-mode">Skicka som</Label>
            <Select value={mode} onValueChange={(v) => setMode(v as "invoice" | "journal")}>
              <SelectTrigger id="b-mode"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="invoice">Fakturautkast per företag</SelectItem>
                <SelectItem value="journal">Journalverifikat (löneunderlag)</SelectItem>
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
              <Label htmlFor="b-rate">Timpris (kr, exkl. moms)</Label>
              <Input id="b-rate" inputMode="decimal" value={hourlyRate} onChange={(e) => setHourlyRate(e.target.value)} />
            </div>
          </div>
        )}
      </div>

      {hoursQ.isLoading ? (
        <p className="text-sm text-muted-foreground">Räknar timmar…</p>
      ) : (hoursQ.data?.companies.length ?? 0) === 0 ? (
        <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-8 text-center">
          Inga avslutade arbetspass i perioden.
        </p>
      ) : (
        <div className="border border-border rounded-md bg-card overflow-x-auto">
          <table className="w-full text-sm min-w-[520px]">
            <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Företag</th>
                <th className="px-4 py-2.5">Org.nr</th>
                <th className="px-4 py-2.5">Timmar</th>
                <th className="px-4 py-2.5">Kund i Bokio</th>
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
                          <SelectValue placeholder={connected ? "Välj kund" : "Koppla Bokio först"} />
                        </SelectTrigger>
                        <SelectContent>
                          {(customersQ.data ?? []).map((f) => (
                            <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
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
          disabled={!connected || sendMut.isPending || (hoursQ.data?.companies.length ?? 0) === 0}
        >
          {mode === "invoice" ? <FileText className="h-4 w-4 mr-1.5" /> : <BookText className="h-4 w-4 mr-1.5" />}
          {sendMut.isPending
            ? "Skickar…"
            : mode === "invoice"
              ? "Skapa fakturautkast i Bokio"
              : "Skicka journalunderlag till Bokio"}
        </CtaPill>
      </div>

      {exportsQ.data && exportsQ.data.length > 0 && (
        <div className="border border-border rounded-md bg-card overflow-x-auto">
          <div className="px-4 py-2.5 border-b border-border text-xs uppercase text-muted-foreground">
            Senaste exporter till Bokio
          </div>
          <table className="w-full text-sm min-w-[520px]">
            <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Datum</th>
                <th className="px-4 py-2.5">Typ</th>
                <th className="px-4 py-2.5">Period</th>
                <th className="px-4 py-2.5">Rader</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {exportsQ.data.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-2.5">{new Date(row.created_at).toLocaleString("sv-SE")}</td>
                  <td className="px-4 py-2.5 capitalize">{row.mode}</td>
                  <td className="px-4 py-2.5">{row.period_start}–{row.period_end}</td>
                  <td className="px-4 py-2.5">{row.rows_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
