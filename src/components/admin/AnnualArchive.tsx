import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Archive, Download, Loader2, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getReceiptPdf } from "@/utils/receipt-pdf.functions";
import { ARCHIVE_BUCKET, archiveMissing, buildYearArchive, loadArchiveSource } from "@/lib/bookkeeping-archive";
import { deliverFile } from "@/lib/app-share";
import type { AnnualForm } from "@/lib/k2-report";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export function AnnualArchive({ year, form }: { year: string; form: AnnualForm }) {
  const qc = useQueryClient();
  const fetchPdf = useServerFn(getReceiptPdf);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [source, setSource] = useState<Awaited<ReturnType<typeof loadArchiveSource>> | null>(null);
  const [approved, setApproved] = useState(false);
  const [ready, setReady] = useState<{ blob: Blob; year: string } | null>(null);
  const archives = useQuery({ queryKey: ["bk-year-archives"], queryFn: async () => {
    const { data, error } = await supabase.from("bookkeeping_year_archives").select("fiscal_year,archive_id,status,storage_path,archived_at,manifest").order("fiscal_year", { ascending: false });
    if (error) throw error;
    return data ?? [];
  } });
  const current = archives.data?.find((a) => a.fiscal_year === Number(year));
  const refresh = () => { for (const key of ["bk-year-archives", "bk-annual-report", "bk-vouchers", "bk-voucher-lines"]) void qc.invalidateQueries({ queryKey: [key] }); };
  async function preview() {
    setBusy(true); setApproved(false); setProgress("Kontrollerar hela årets underlag …");
    try { setSource(await loadArchiveSource(year, form)); }
    catch { toast.error("Kunde inte läsa årets underlag. Inget har arkiverats."); }
    finally { setBusy(false); }
  }
  async function archive() {
    if (!source || !approved) return;
    setBusy(true);
    let archiveId: string | null = null;
    try {
      const { data: started, error } = await supabase.rpc("bookkeeping_begin_archive", { y: Number(year), report_data: JSON.parse(JSON.stringify(form)) });
      if (error || !started) throw error ?? new Error("Arkiveringen kunde inte starta");
      archiveId = started.archive_id;
      // Re-read after the database has frozen the year; preview data is never the final source.
      const frozen = await loadArchiveSource(year, form);
      const missing = archiveMissing(form, frozen.figures, frozen.vouchers.length, Number(new Intl.DateTimeFormat("sv-SE", { year: "numeric", timeZone: "Europe/Stockholm" }).format(new Date())));
      if (missing.length) throw new Error(`Komplettera först: ${missing.join(", ")}`);
      const { blob, manifest } = await buildYearArchive(year, form, frozen, (id) => fetchPdf({ data: { receiptId: id } }), setProgress);
      const uploaded = await supabase.storage.from(ARCHIVE_BUCKET).upload(started.storage_path, blob, { contentType: "application/zip", upsert: false });
      if (uploaded.error) throw uploaded.error;
      const finished = await supabase.rpc("bookkeeping_finish_archive", { y: Number(year), aid: started.archive_id, file_manifest: manifest });
      if (finished.error) throw finished.error;
      archiveId = null;
      setReady({ blob, year }); setSource(null); refresh();
      toast.success(`År ${year} är arkiverat och låst`);
    } catch (e) {
      if (archiveId) {
        const cancelled = await supabase.rpc("bookkeeping_cancel_archive", { y: Number(year), aid: archiveId });
        if (cancelled.error) toast.error("Arkiveringen avbröts men året är fortfarande tillfälligt låst. Använd Avbryt ofullständig arkivering.");
      }
      refresh(); toast.error(e instanceof Error ? e.message : (e as { message?: string })?.message ?? "Arkiveringen misslyckades");
    } finally { setBusy(false); }
  }
  async function prepareDownload(path: string, selectedYear: number) {
    setBusy(true); setProgress("Hämtar det sparade arkivet …");
    try {
      const { data, error } = await supabase.storage.from(ARCHIVE_BUCKET).download(path);
      if (error || !data) throw error;
      setReady({ blob: data, year: String(selectedYear) });
    } catch { toast.error("Arkivet kunde inte hämtas"); }
    finally { setBusy(false); }
  }
  const missing = source ? archiveMissing(form, source.figures, source.vouchers.length, Number(new Intl.DateTimeFormat("sv-SE", { year: "numeric", timeZone: "Europe/Stockholm" }).format(new Date()))) : [];
  return <Card>
    <CardHeader><CardTitle className="flex items-center gap-2"><Archive className="h-5 w-5" />Årsarkiv</CardTitle></CardHeader>
    <CardContent className="space-y-3">
      <p className="text-sm text-muted-foreground">Spara ett avslutat år som ett privat ZIP-arkiv med samtliga verifikat, uppladdade bilagor, kundfakturor/kvitton, årsredovisning och årsstämmoprotokoll. Inget raderas. Året låses först efter din bekräftelse; nya årsserier börjar automatiskt.</p>
      <p className="text-xs text-muted-foreground">Befintliga nummer behålls. Från 2027 börjar varje års verifikat på V1 och kundfakturor/kvitton på A00001. Spara även undertecknade original separat.</p>
      {archives.isError && <p className="text-sm text-destructive">Årsarkiven kunde inte läsas. Försök igen.</p>}
      <Button variant="outline" onClick={preview} disabled={busy || archives.isPending || !!current}><Archive className="mr-2 h-4 w-4" />Arkivera år {year}</Button>
      {busy && <p role="status" className="flex items-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" />{progress}</p>}
      {archives.data?.map((a) => <div key={a.fiscal_year} className="flex flex-wrap items-center gap-2 rounded-lg border border-border p-3">
        <span className="mr-auto text-sm font-medium"><LockKeyhole className="mr-1 inline h-4 w-4" />{a.fiscal_year} · {a.status === "archived" ? "Arkiverat och låst" : "Ofullständig arkivering – tillfälligt låst"}</span>
        {a.status === "archived" ? <Button size="sm" variant="outline" disabled={busy} onClick={() => prepareDownload(a.storage_path, a.fiscal_year)}>Förbered nedladdning {a.fiscal_year}</Button> : <Button size="sm" variant="outline" disabled={busy} onClick={async () => {
          setBusy(true);
          const { error } = await supabase.rpc("bookkeeping_cancel_archive", { y: a.fiscal_year, aid: a.archive_id });
          if (error) toast.error(error.message); else { toast.success(`År ${a.fiscal_year} är upplåst`); refresh(); }
          setBusy(false);
        }}>Avbryt ofullständig arkivering</Button>}
      </div>)}
      {ready && <Button onClick={() => deliverFile(ready.blob, `Valverick-arsarkiv-${ready.year}.zip`)}><Download className="mr-2 h-4 w-4" />Ladda ner årsarkiv {ready.year}</Button>}
      <Dialog open={!!source} onOpenChange={(open) => { if (!open && !busy) setSource(null); }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>Arkivera år {year}</DialogTitle><DialogDescription>Kontrollera underlaget innan du låser året. Detta ändrar inga nummer i nästa års serie.</DialogDescription></DialogHeader>
          <p className="text-sm">{source?.vouchers.length} verifikat · {source?.receipts.length} kundfakturor/kvitton · {source?.vouchers.filter((v) => v.attachment_path).length} uppladdade bilagor</p>
          {missing.length > 0 ? <div className="text-sm"><p className="font-medium">Komplettera före arkivering:</p><ul className="list-disc pl-5">{missing.map((m, i) => <li key={i}>{m}</li>)}</ul></div> : <label className="flex items-start gap-2 text-sm"><Checkbox checked={approved} disabled={busy} onCheckedChange={(v) => setApproved(v === true)} /><span>Året är färdigbokfört och avstämt. Jag har granskat årsredovisningen och protokollet och vill låsa året. Undertecknade original sparas separat.</span></label>}
          {busy && <p role="status" className="text-sm">{progress}</p>}
          <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy} onClick={() => setSource(null)}>Avbryt</Button><Button disabled={busy || !approved || missing.length > 0} onClick={archive}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Spara arkiv och lås år {year}</Button></div>
        </DialogContent>
      </Dialog>
    </CardContent>
  </Card>;
}