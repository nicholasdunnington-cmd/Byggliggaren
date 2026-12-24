import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { deliverFile } from "@/lib/app-share";
import { invoiceStage, jobActivity, jobChip, priceHeadline } from "@/lib/ek-jobs";
import { exportCsv, exportFilename, exportRow, isOverdue, paidByMonth, type EkExportRow } from "@/lib/ek-export";
import { EkStatusChip } from "./EkShell";
import type { EkListJob } from "./ek-jobs-query";

/** One compact row in the job list: customer and price, what and where, status and when. */
export function EkJobCard({ job, overdue }: { job: EkListJob; overdue?: boolean }) {
  return <Link to="/jobb/$id" params={{ id: job.id }} className="ek-card ek-job-card">
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
      <p className="truncate font-semibold">{job.customer_name}</p>
      <p className="text-sm font-semibold tabular-nums">{priceHeadline(job)}</p>
    </div>
    <p className="flex min-w-0 gap-1 text-sm text-muted-foreground"><span className="truncate">{job.description}</span>{job.address && <span className="max-w-[55%] shrink-0 truncate">· {job.address.split(",")[0]}</span>}</p>
    <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
      <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"><EkStatusChip {...jobChip(job)} />{job.changeWaiting && <span className="ek-chip" data-status="skickat">Tillägg väntar</span>}{overdue && <span className="ek-chip" data-status="forfallen">Förfallen</span>}<span className="text-xs text-muted-foreground">{jobActivity(job)}</span></p>
      <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
    </div>
  </Link>;
}

const heading = "mb-2 text-sm font-semibold text-muted-foreground";

/**
 * Finished jobs: what to invoice on top with a tick per job and one export file, then what awaits payment,
 * and paid jobs folded away by month so the list stays short however many jobs there are.
 */
export function EkInvoiceLists({ jobs }: { jobs: EkListJob[] }) {
  const qc = useQueryClient();
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [showPaid, setShowPaid] = useState(false);
  const staged = (stage: "fakturera" | "fakturerat" | "betalt") => jobs.filter(job => invoiceStage(job) === stage);
  const toInvoice = staged("fakturera"); const invoiced = staged("fakturerat"); const paid = staged("betalt");
  const ids = toInvoice.map(job => job.id);
  const now = new Date();

  // Beloppen hämtas i förväg, så att filen kan lämnas direkt vid trycket – telefonen kräver det för delningsrutan.
  const details = useQuery({
    queryKey: ["ek-export", ids.join(",")],
    enabled: ids.length > 0,
    gcTime: 0,
    queryFn: async () => {
      const [jobRows, changeRows] = await Promise.all([
        supabase.from("ek_jobs").select("id, customer_name, address, description, price_model, fixed_price, hourly_rate, material_price, other_price, other_label, material_markup_pct, status, total_hours, material_total, rot_eligible, payment_days").in("id", ids),
        supabase.from("ek_changes").select("job_id, description, price_model, fixed_price, hourly_rate, material_price, other_price, other_label, material_markup_pct, status").in("job_id", ids).order("created_at").limit(1000),
      ]);
      if (jobRows.error) throw jobRows.error;
      if (changeRows.error) throw changeRows.error;
      return new Map<string, EkExportRow | null>(jobRows.data.map(job => [job.id, exportRow(job, changeRows.data.filter(change => change.job_id === job.id))]));
    },
  });
  const ready = (id: string) => details.data?.get(id) ?? null;
  const exportable = ids.filter(id => ready(id));
  const chosen = exportable.filter(id => picked.has(id));
  const refresh = () => qc.invalidateQueries({ queryKey: ["ek-jobs"] });

  const undo = useMutation({
    mutationFn: async (done: string[]) => { const { error } = await supabase.from("ek_jobs").update({ invoiced_at: null }).in("id", done).is("paid_at", null); if (error) throw error; },
    onSuccess: async () => { await refresh(); toast.success("Jobben ligger kvar att fakturera."); },
    onError: () => toast.error("Kunde inte ångra. Ta bort bocken Fakturerat inne på jobbet."),
  });
  const exportJobs = useMutation({
    mutationFn: async (done: string[]) => {
      const rows = done.flatMap(id => { const row = ready(id); return row ? [row] : []; });
      await deliverFile(new Blob([exportCsv(rows)], { type: "text/csv;charset=utf-8" }), exportFilename(new Date()));
      const { error } = await supabase.from("ek_jobs").update({ invoiced_at: new Date().toISOString() }).in("id", done).is("invoiced_at", null);
      if (error) throw new Error("mark");
      return done;
    },
    onSuccess: async done => {
      setPicked(new Set());
      await refresh();
      toast.success(done.length === 1 ? "Jobbet är markerat som fakturerat." : `${done.length} jobb är markerade som fakturerade.`, { duration: 10_000, action: { label: "Ångra", onClick: () => undo.mutate(done) } });
    },
    onError: (error: Error) => toast.error(error.message === "mark" ? "Filen är skapad, men jobben kunde inte markeras som fakturerade. Bocka i Fakturerat inne på jobben." : "Filen kunde inte skapas. Försök igen."),
  });
  const toggle = (id: string) => setPicked(current => { const next = new Set(current); if (next.has(id)) next.delete(id); else next.add(id); return next; });

  return <>
    {toInvoice.length > 0 && <section className="mt-6" aria-label="Ska faktureras">
      <div className="mb-1 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-muted-foreground">Ska faktureras</h2>
        {exportable.length > 1 && <button type="button" className="ek-link text-sm" onClick={() => setPicked(chosen.length === exportable.length ? new Set() : new Set(exportable))}>{chosen.length === exportable.length ? "Avmarkera alla" : "Välj alla"}</button>}
      </div>
      <p className="mb-2 text-xs text-muted-foreground">Kryssa i jobben och exportera en fil till bokföringsprogrammet. Jobben markeras då som fakturerade.</p>
      {details.isError && <p className="mb-2 text-sm">Beloppen kunde inte hämtas. <button type="button" className="ek-link" onClick={() => { void details.refetch(); }}>Försök igen</button></p>}
      <ul className="space-y-2">{toInvoice.map(job => <li key={job.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <input type="checkbox" className="size-6" aria-label={`Välj ${job.customer_name} för export`} checked={picked.has(job.id) && !!ready(job.id)} disabled={!ready(job.id) || exportJobs.isPending} onChange={() => toggle(job.id)} />
        <div className="min-w-0">
          <EkJobCard job={job} />
          {details.data && !ready(job.id) && <p className="mt-1 text-xs text-muted-foreground">Fyll i timmar på jobbet, så går det att exportera.</p>}
        </div>
      </li>)}</ul>
      {chosen.length > 0 && <button type="button" className="ha-primary mt-3 w-full" disabled={exportJobs.isPending} onClick={() => exportJobs.mutate(chosen)}>{exportJobs.isPending ? "Skapar filen…" : `Exportera ${chosen.length} jobb`}</button>}
    </section>}
    {invoiced.length > 0 && <section className="mt-6" aria-label="Fakturerat, väntar på betalning">
      <h2 className={heading}>Fakturerat, väntar på betalning</h2>
      <ul className="space-y-2">{invoiced.map(job => <li key={job.id}><EkJobCard job={job} overdue={isOverdue(job, now)} /></li>)}</ul>
    </section>}
    {paid.length > 0 && <section className="mt-6" aria-label="Betalt">
      <button type="button" className="ek-card ek-row" aria-expanded={showPaid} onClick={() => setShowPaid(open => !open)}><span>{showPaid ? "Dölj betalda" : "Visa betalda"} ({paid.length})</span>{showPaid ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}</button>
      {showPaid && paidByMonth(paid).map(group => <div key={group.month} className="mt-4">
        <h3 className={`${heading} first-letter:uppercase`}>{group.month}</h3>
        <ul className="space-y-2">{group.rows.map(job => <li key={job.id}><EkJobCard job={job} /></li>)}</ul>
      </div>)}
    </section>}
  </>;
}
