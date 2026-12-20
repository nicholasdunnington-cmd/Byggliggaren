import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EkShell, EkStatusChip } from "@/components/entreprenadkoll/EkShell";
import { EkJobForm, type EkJobValues } from "@/components/entreprenadkoll/EkJobForm";
import { ekHead, requireEntreprenadkollPage } from "@/lib/entreprenadkoll-pages";
import { ekJobTab, formatKr, jobMatchesTab } from "@/lib/ek-jobs";
import { useAppMode } from "@/lib/app-mode";
import { ekJobsQuery } from "@/components/entreprenadkoll/ek-jobs-query";
import { useEkAccess, useEkAccount } from "@/components/entreprenadkoll/EkAccount";

export const Route = createFileRoute("/jobb/")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { tab?: string; new?: boolean } => ({
    ...(typeof search["tab"] === "string" ? { tab: search["tab"] } : {}),
    ...(search["new"] === true ? { new: true } : {}),
  }),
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
  const search = Route.useSearch();
  const app = useAppMode();
  const creating = search.new === true;
  const tab = ekJobTab(search.tab);
  const setCreating = (value: boolean) => { void navigate({ to: "/jobb", search: value ? { ...search, new: true } : { tab: search.tab ?? "ongoing" } }); };
  // Efter provperioden utan abonnemang går jobben att läsa men inte att lägga till; databasen har samma regel.
  const locked = useEkAccess()?.state === "ended";
  const { data: jobs, isLoading, isError, refetch } = useQuery(ekJobsQuery);
  const account = useEkAccount();
  const create = useMutation({
    mutationFn: async (input: { values: EkJobValues; rate: number | null }) => {
      const { data, error } = await supabase.from("ek_jobs").insert(input.values).select("id").single();
      if (error) throw error;
      // Firman och timpriset följer med till nästa jobb; ett misslyckat sparande här får aldrig stoppa jobbet.
      if (account.data) {
        await supabase.from("ek_accounts").update({ firm_name: input.values.firm_name, firm_org_nr: input.values.firm_org_nr, ...(input.rate != null ? { default_hourly_rate: input.rate } : {}) }).eq("user_id", account.data.user_id);
      }
      return data.id;
    },
    onSuccess: async id => {
      await Promise.all([qc.invalidateQueries({ queryKey: ["ek-jobs"] }), qc.invalidateQueries({ queryKey: ["ek-account"] })]);
      void navigate({ to: "/jobb/$id", params: { id } });
    },
    onError: (error: { message?: string }) => toast.error(error.message?.startsWith("Provperioden") ? error.message : "Jobbet kunde inte sparas. Försök igen."),
  });

  if (creating && !locked) {
    const last = jobs?.[0];
    let firm = account.data?.firm_name || "";
    // Firmanamn som sparats i telefonen innan kontot kunde minnas det.
    if (!firm) { try { firm = window.localStorage.getItem(FIRM_KEY) ?? last?.firm_name ?? ""; } catch { firm = last?.firm_name ?? ""; } }
    return <EkShell hideBottomNav hideAccountNotice>
      <h1 className="mb-2 text-2xl font-semibold tracking-tight">Nytt jobb</h1>
      {account.isLoading || isLoading
        ? <p className="text-sm text-muted-foreground">Hämtar dina uppgifter…</p>
        : <EkJobForm stepped initial={{ firm_name: firm, firm_org_nr: account.data?.firm_org_nr ?? "" }} defaultRate={account.data?.default_hourly_rate ?? last?.hourly_rate ?? null} submitLabel="Spara jobbet" busy={create.isPending} onSubmit={(values, used) => create.mutate({ values, rate: used.rate })} onCancel={() => setCreating(false)} />}
    </EkShell>;
  }

  const open = (jobs ?? []).filter(job => job.status !== "klart");
  const done = (jobs ?? []).filter(job => job.status === "klart");
  const titles = { ongoing: "Pågående jobb", waiting: "Väntar på svar", done: "Klara för fakturering" };
  const groups = app.native
    ? [{ title: titles[tab], rows: (jobs ?? []).filter(job => jobMatchesTab(job, tab)) }, ...(tab === "ongoing" ? [{ title: "Utkast", rows: (jobs ?? []).filter(job => job.status === "utkast") }] : [])]
    : [{ title: "Pågående", rows: open }, { title: "Klara för fakturering", rows: done }];
  return <EkShell>
    <div className="flex items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">{app.native ? titles[tab] : "Mina jobb"}</h1>
      {!app.native && <button className="ha-primary" disabled={locked} onClick={() => setCreating(true)}><Plus size={18} /> Nytt jobb</button>}
    </div>
    {isLoading && <p className="mt-6 text-sm text-muted-foreground">Hämtar dina jobb…</p>}
    {isError && <div className="ek-card mt-6"><p className="text-sm">Jobben kunde inte hämtas.</p><button className="ek-link" onClick={() => { void refetch(); }}>Försök igen</button></div>}
    {jobs && jobs.length === 0 && <div className="ek-card mt-6 text-center">
      <h2 className="text-lg font-semibold">Inga jobb än</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">Lägg upp ditt första jobb: kund, vad som ska göras och pris. Sedan skickar du det till kunden för klartecken.</p>
      <button className="ha-primary mt-4" disabled={locked} onClick={() => setCreating(true)}><Plus size={18} /> Nytt jobb</button>
    </div>}
    {app.native && jobs && jobs.length > 0 && groups.every(group => group.rows.length === 0) && <p className="ek-card mt-6 text-sm text-muted-foreground">{tab === "waiting" ? "Inga jobb eller tillägg väntar på kundens svar." : tab === "done" ? "Inga jobb är klara för fakturering än." : "Inga godkända jobb än. Skickade avtal finns under Väntar svar."}</p>}
    {groups.map(group => group.rows.length > 0 && <section key={group.title} className="mt-6" aria-label={group.title}>
      {(!app.native || group.title === "Utkast") && <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{group.title}</h2>}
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
