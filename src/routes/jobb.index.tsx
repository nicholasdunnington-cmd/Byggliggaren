import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EkShell, EkStatusChip } from "@/components/entreprenadkoll/EkShell";
import { EkJobForm, type EkJobValues } from "@/components/entreprenadkoll/EkJobForm";
import { ekHead, requireEntreprenadkollPage } from "@/lib/entreprenadkoll-pages";
import { formatKr } from "@/lib/ek-jobs";
import { useEkAccess } from "@/components/entreprenadkoll/EkAccount";

export const Route = createFileRoute("/jobb/")({
  ssr: false,
  head: () => ekHead("Mina jobb", "Dina jobb i Entreprenadkoll: avtal, tillägg och kundens klartecken."),
  beforeLoad: async () => {
    requireEntreprenadkollPage();
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/logga-in" });
  },
  component: JobsPage,
});

const FIRM_KEY = "ek-firm-name";

function JobsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  // Efter provperioden utan abonnemang går jobben att läsa men inte att lägga till; databasen har samma regel.
  const locked = useEkAccess()?.state === "ended";
  const { data: jobs, isLoading, isError, refetch } = useQuery({
    queryKey: ["ek-jobs"],
    queryFn: async () => {
      const [jobsResult, pending] = await Promise.all([
        supabase.from("ek_jobs").select("id, firm_name, customer_name, address, description, price_model, fixed_price, hourly_rate, status, created_at").order("created_at", { ascending: false }).order("id").limit(300),
        supabase.from("ek_changes").select("job_id").eq("status", "skickat").limit(500),
      ]);
      if (jobsResult.error) throw jobsResult.error;
      if (pending.error) throw pending.error;
      const waiting = new Set(pending.data.map(row => row.job_id));
      return jobsResult.data.map(job => ({ ...job, changeWaiting: waiting.has(job.id) }));
    },
  });
  const create = useMutation({
    mutationFn: async (values: EkJobValues) => {
      const { data, error } = await supabase.from("ek_jobs").insert(values).select("id").single();
      if (error) throw error;
      try { window.localStorage.setItem(FIRM_KEY, values.firm_name); } catch { /* sparas bara som bekvämlighet */ }
      return data.id;
    },
    onSuccess: async id => {
      await qc.invalidateQueries({ queryKey: ["ek-jobs"] });
      void navigate({ to: "/jobb/$id", params: { id } });
    },
    onError: (error: { message?: string }) => toast.error(error.message?.startsWith("Provperioden") ? error.message : "Jobbet kunde inte sparas. Försök igen."),
  });

  if (creating) {
    let firm = jobs?.[0]?.firm_name ?? "";
    try { firm = window.localStorage.getItem(FIRM_KEY) ?? firm; } catch { /* ingen sparad firma */ }
    return <EkShell>
      <h1 className="text-2xl font-semibold tracking-tight">Nytt jobb</h1>
      <p className="mb-5 mt-1 text-sm text-muted-foreground">Skriv vad ni kommit överens om. Du skickar det till kunden i nästa steg.</p>
      <EkJobForm initial={{ firm_name: firm }} submitLabel="Spara jobbet" busy={create.isPending} onSubmit={values => create.mutate(values)} onCancel={() => setCreating(false)} />
    </EkShell>;
  }

  const open = (jobs ?? []).filter(job => job.status !== "klart");
  const done = (jobs ?? []).filter(job => job.status === "klart");
  return <EkShell>
    <div className="flex items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">Mina jobb</h1>
      <button className="ha-primary" disabled={locked} onClick={() => setCreating(true)}><Plus size={18} /> Nytt jobb</button>
    </div>
    {isLoading && <p className="mt-6 text-sm text-muted-foreground">Hämtar dina jobb…</p>}
    {isError && <div className="ek-card mt-6"><p className="text-sm">Jobben kunde inte hämtas.</p><button className="ek-link" onClick={() => { void refetch(); }}>Försök igen</button></div>}
    {jobs && jobs.length === 0 && <div className="ek-card mt-6 text-center">
      <h2 className="text-lg font-semibold">Inga jobb än</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">Lägg upp ditt första jobb: kund, vad som ska göras och pris. Sedan skickar du det till kunden för klartecken.</p>
      <button className="ha-primary mt-4" disabled={locked} onClick={() => setCreating(true)}><Plus size={18} /> Nytt jobb</button>
    </div>}
    {[{ title: "Pågående", rows: open }, { title: "Klara för fakturering", rows: done }].map(group => group.rows.length > 0 && <section key={group.title} className="mt-6" aria-label={group.title}>
      <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{group.title}</h2>
      <ul className="space-y-2">{group.rows.map(job => <li key={job.id}>
        <Link to="/jobb/$id" params={{ id: job.id }} className="ek-card grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <div className="min-w-0">
            <p className="truncate font-semibold">{job.customer_name}</p>
            <p className="truncate text-sm text-muted-foreground">{job.description}</p>
            <p className="mt-2 flex flex-wrap items-center gap-2"><EkStatusChip status={job.status} />{job.changeWaiting && <span className="ek-chip" data-status="skickat">Tillägg väntar</span>}<span className="text-xs text-muted-foreground">{job.price_model === "fast" ? (job.fixed_price != null ? formatKr(job.fixed_price) : "") : "Löpande räkning"}</span></p>
          </div>
          <ChevronRight size={20} className="shrink-0 text-muted-foreground" />
        </Link>
      </li>)}</ul>
    </section>)}
  </EkShell>;
}
