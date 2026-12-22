import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EkShell, EkStatusChip } from "@/components/entreprenadkoll/EkShell";
import { EkJobForm, type EkJobValues } from "@/components/entreprenadkoll/EkJobForm";
import { ekHead, requireEntreprenadkollPage } from "@/lib/entreprenadkoll-pages";
import { customerUrl, ekDefaultTab, ekJobTab, invoiceStage, jobActivity, jobChip, jobMatchesTab, priceHeadline, type EkJobTab } from "@/lib/ek-jobs";
import { customerDelivery, type EkDelivery } from "@/lib/ek-delivery";
import { useAppMode } from "@/lib/app-mode";
import { ekJobsQuery } from "@/components/entreprenadkoll/ek-jobs-query";
import { rememberEkTerms, useEkAccess, useEkAccount } from "@/components/entreprenadkoll/EkAccount";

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
  const setCreating = (value: boolean) => { void navigate({ to: "/jobb", search: value ? { ...search, new: true } : { tab: search.tab ?? "ongoing" } }); };
  // Efter provperioden utan abonnemang går jobben att läsa men inte att lägga till; databasen har samma regel.
  const locked = useEkAccess()?.state === "ended";
  const { data: jobs, isLoading, isError, refetch } = useQuery(ekJobsQuery);
  // Utan valt läge öppnas listan där det finns något att göra.
  const tab = search.tab ? ekJobTab(search.tab) : ekDefaultTab(jobs ?? []);
  const account = useEkAccount();
  const create = useMutation({
    mutationFn: async (input: { values: EkJobValues; rate: number | null; send: boolean; channel: EkDelivery }) => {
      const { data, error } = await supabase.from("ek_jobs").insert(input.values).select("id, token").single();
      if (error) throw error;
      // Firman och timpriset följer med till nästa jobb; ett misslyckat sparande här får aldrig stoppa jobbet.
      if (account.data) {
        await supabase.from("ek_accounts").update({ firm_name: input.values.firm_name, firm_org_nr: input.values.firm_org_nr, firm_logo_data: input.values.firm_logo_data, ...(input.rate != null ? { default_hourly_rate: input.rate } : {}) }).eq("user_id", account.data.user_id);
        await rememberEkTerms(account.data.user_id, input.values);
      }
      // Jobbet sparas alltid först som utkast; går det inte att skicka finns det kvar att skicka från jobbets sida.
      const sent = input.send && !(await supabase.from("ek_jobs").update({ status: "skickat" }).eq("id", data.id)).error;
      return { id: data.id, token: data.token, sent, input };
    },
    onSuccess: async ({ id, token, sent, input }) => {
      void navigate({ to: "/jobb/$id", params: { id } });
      if (sent) {
        const delivery = customerDelivery(input.values, { kind: "avtal", firmName: input.values.firm_name, customerName: input.values.customer_name, address: input.values.address, url: customerUrl(window.location.origin, token) }, input.channel);
        if (delivery.href) window.location.href = delivery.href;
        else { try { await navigator.clipboard.writeText(delivery.text); toast.success("Meddelandet är kopierat. Klistra in det till kunden."); } catch { toast.error("Kunde inte kopiera. Kopiera kundens länk från jobbet."); } }
      } else if (input.send) toast.error("Jobbet är sparat som utkast men kunde inte skickas. Försök igen från jobbet.");
      await Promise.all([qc.invalidateQueries({ queryKey: ["ek-jobs"] }), qc.invalidateQueries({ queryKey: ["ek-account"] })]);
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
        : <EkJobForm stepped initial={{ firm_name: firm, firm_org_nr: account.data?.firm_org_nr ?? "", firm_logo_data: account.data?.firm_logo_data ?? "", ...(account.data?.default_payment_days ? { payment_days: account.data.default_payment_days } : {}) }} savedTerms={account.data?.saved_extra_terms ?? ""} defaultRate={account.data?.default_hourly_rate ?? last?.hourly_rate ?? null} submitLabel="Spara jobbet" busy={create.isPending} onSubmit={(values, used) => create.mutate({ values, rate: used.rate, send: used.send, channel: used.channel })} onCancel={() => setCreating(false)} />}
    </EkShell>;
  }

  const open = (jobs ?? []).filter(job => job.status !== "klart");
  // Klara jobb delas upp efter hur långt faktureringen kommit.
  const staged = (stage: "fakturera" | "fakturerat" | "betalt") => (jobs ?? []).filter(job => invoiceStage(job) === stage);
  const doneGroups = [{ title: "Att fakturera", rows: staged("fakturera") }, { title: "Fakturerat, väntar på betalning", rows: staged("fakturerat") }, { title: "Betalt", rows: staged("betalt") }];
  const titles = { ongoing: "Pågående jobb", waiting: "Väntar på kundens svar", done: "Klara för fakturering" };
  const tabs: { id: EkJobTab; label: string }[] = [{ id: "waiting", label: "Avtal" }, { id: "ongoing", label: "Pågående" }, { id: "done", label: "Fakturera" }];
  const isDraft = (job: { status: string; changeWaiting: boolean }) => job.status === "utkast" && !job.changeWaiting;
  // Fliken visar hur många jobb den innehåller; utkasten räknas till avtalen.
  // Betalda jobb är avslutade och räknas inte med.
  const tabCount = (id: EkJobTab) => (jobs ?? []).filter(job => (jobMatchesTab(job, id) && invoiceStage(job) !== "betalt") || (id === "waiting" && isDraft(job))).length;
  // Utkast hör till avtalen: de är ännu inte skickade till kunden.
  const groups = app.native
    ? tab === "done" ? doneGroups : [{ title: titles[tab], rows: (jobs ?? []).filter(job => jobMatchesTab(job, tab)) }, ...(tab === "waiting" ? [{ title: "Utkast, inte skickade", rows: (jobs ?? []).filter(isDraft) }] : [])]
    : [{ title: "Pågående", rows: open }, ...doneGroups];
  return <EkShell>
    <div className="flex items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">Mina jobb</h1>
      {!app.native && <button className="ha-primary" disabled={locked} onClick={() => setCreating(true)}><Plus size={18} /> Nytt jobb</button>}
    </div>
    {app.native && jobs && jobs.length > 0 && <nav className="ek-tabs mt-4" aria-label="Visa jobb">
      {tabs.map(item => { const count = tabCount(item.id); return <Link key={item.id} to="/jobb" search={{ tab: item.id }} aria-current={tab === item.id ? "page" : undefined}>{item.label}{count > 0 && <span className="ek-tab-count" aria-label={`${count} jobb`}>{count > 99 ? "99+" : count}</span>}</Link>; })}
    </nav>}
    {isLoading && <p className="mt-6 text-sm text-muted-foreground">Hämtar dina jobb…</p>}
    {isError && <div className="ek-card mt-6"><p className="text-sm">Jobben kunde inte hämtas.</p><button className="ek-link" onClick={() => { void refetch(); }}>Försök igen</button></div>}
    {jobs && jobs.length === 0 && <div className="ek-card mt-6 text-center">
      <h2 className="text-lg font-semibold">Inga jobb än</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">Lägg upp ditt första jobb: kund, vad som ska göras och pris. Sedan skickar du det till kunden för klartecken.</p>
      <button className="ha-primary mt-4" disabled={locked} onClick={() => setCreating(true)}><Plus size={18} /> Nytt jobb</button>
    </div>}
    {app.native && jobs && jobs.length > 0 && groups.every(group => group.rows.length === 0) && <p className="ek-card mt-6 text-sm text-muted-foreground">{tab === "waiting" ? "Inga utkast, och inget väntar på kundens svar." : tab === "done" ? "Inga jobb är klara för fakturering än. Markera ett pågående jobb som klart när arbetet är utfört." : "Inga godkända jobb än. Skickade avtal finns under Avtal."}</p>}
    {groups.map(group => group.rows.length > 0 && <section key={group.title} className="mt-6" aria-label={group.title}>
      {(!app.native || tab !== "ongoing") && <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{group.title}</h2>}
      <ul className="space-y-2">{group.rows.map(job => <li key={job.id}>
        <Link to="/jobb/$id" params={{ id: job.id }} className="ek-card ek-job-card">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
            <p className="truncate font-semibold">{job.customer_name}</p>
            <p className="text-sm font-semibold tabular-nums">{priceHeadline(job)}</p>
          </div>
          <p className="flex min-w-0 gap-1 text-sm text-muted-foreground"><span className="truncate">{job.description}</span>{job.address && <span className="max-w-[55%] shrink-0 truncate">· {job.address.split(",")[0]}</span>}</p>
          <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"><EkStatusChip {...jobChip(job)} />{job.changeWaiting && <span className="ek-chip" data-status="skickat">Tillägg väntar</span>}<span className="text-xs text-muted-foreground">{jobActivity(job)}</span></p>
            <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
          </div>
        </Link>
      </li>)}</ul>
    </section>)}
  </EkShell>;
}
