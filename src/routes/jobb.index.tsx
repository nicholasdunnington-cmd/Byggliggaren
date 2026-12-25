import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ClipboardPen, Plus, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EkShell } from "@/components/entreprenadkoll/EkShell";
import { EkInvoiceLists, EkJobCard } from "@/components/entreprenadkoll/EkInvoiceLists";
import { EkJobForm, type EkJobValues } from "@/components/entreprenadkoll/EkJobForm";
import { ekHead, requireEntreprenadkollPage } from "@/lib/entreprenadkoll-pages";
import { customerUrl, ekDefaultTab, ekJobTab, invoiceStage, jobMatchesTab, type EkJobTab } from "@/lib/ek-jobs";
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
        await supabase.from("ek_accounts").update({ firm_name: input.values.firm_name, firm_org_nr: input.values.firm_org_nr, firm_logo_data: input.values.firm_logo_data, firm_phone: input.values.firm_phone, firm_email: input.values.firm_email, firm_address: input.values.firm_address, firm_contact: input.values.firm_contact, ...(input.rate != null ? { default_hourly_rate: input.rate } : {}) }).eq("user_id", account.data.user_id);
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
        : <EkJobForm stepped initial={{ firm_name: firm, firm_org_nr: account.data?.firm_org_nr ?? "", firm_logo_data: account.data?.firm_logo_data ?? "", firm_phone: account.data?.firm_phone ?? "", firm_email: account.data?.firm_email ?? "", firm_address: account.data?.firm_address ?? "", firm_contact: account.data?.firm_contact ?? "", warranty: account.data?.saved_warranty ?? "", insurance: account.data?.saved_insurance ?? "", ...(account.data?.default_payment_days ? { payment_days: account.data.default_payment_days } : {}) }} savedTerms={account.data?.saved_extra_terms ?? ""} defaultRate={account.data?.default_hourly_rate ?? last?.hourly_rate ?? null} submitLabel="Spara jobbet" busy={create.isPending} onSubmit={(values, used) => create.mutate({ values, rate: used.rate, send: used.send, channel: used.channel })} onCancel={() => setCreating(false)} />}
    </EkShell>;
  }

  const open = (jobs ?? []).filter(job => job.status !== "klart");
  const done = (jobs ?? []).filter(job => job.status === "klart");
  const titles = { ongoing: "Pågående jobb", waiting: "Väntar på kundens svar" };
  const tabs: { id: EkJobTab; label: string }[] = [{ id: "waiting", label: "Offerter" }, { id: "ongoing", label: "Pågår" }, { id: "done", label: "Att fakturera" }];
  const isDraft = (job: { status: string; changeWaiting: boolean }) => job.status === "utkast" && !job.changeWaiting;
  // Fliken visar hur många jobb den innehåller; utkasten räknas till offerterna.
  // Betalda jobb är avslutade och räknas inte med.
  const tabCount = (id: EkJobTab) => (jobs ?? []).filter(job => (jobMatchesTab(job, id) && invoiceStage(job) !== "betalt") || (id === "waiting" && isDraft(job))).length;
  // Utkast hör till offerterna: de är ännu inte skickade till kunden. Klara jobb har en egen uppställning.
  const groups = app.native
    ? tab === "done" ? [] : [{ title: titles[tab], rows: (jobs ?? []).filter(job => jobMatchesTab(job, tab)) }, ...(tab === "waiting" ? [{ title: "Utkast, inte skickade", rows: (jobs ?? []).filter(isDraft) }] : [])]
    : [{ title: "Pågår", rows: open }];
  const showDone = !app.native || tab === "done";
  return <EkShell>
    <div className="flex items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">Mina jobb</h1>
      {!app.native && jobs && jobs.length > 0 && <button className="ha-primary" disabled={locked} onClick={() => setCreating(true)}><Plus size={18} /> Nytt jobb</button>}
    </div>
    {app.native && jobs && jobs.length > 0 && <nav className="ek-tabs mt-4" aria-label="Visa jobb">
      {tabs.map(item => { const count = tabCount(item.id); return <Link key={item.id} to="/jobb" search={{ tab: item.id }} aria-current={tab === item.id ? "page" : undefined}>{item.label}{count > 0 && <span className="ek-tab-count" aria-label={`${count} jobb`}>{count > 99 ? "99+" : count}</span>}</Link>; })}
    </nav>}
    {isLoading && <p className="mt-6 text-sm text-muted-foreground">Hämtar dina jobb…</p>}
    {isError && <div className="ek-card mt-6"><p className="text-sm">Jobben kunde inte hämtas.</p><button className="ek-link" onClick={() => { void refetch(); }}>Försök igen</button></div>}
    {jobs && jobs.length === 0 && <section className="ek-card ek-first-job mt-6" aria-labelledby="ek-first-job-title">
      <h2 id="ek-first-job-title" className="text-xl font-semibold tracking-tight">Få kundens ja innan du börjar</h2>
      <ol className="ek-first-job-steps" aria-label="Så kommer du igång">
        <li><span className="ek-first-job-icon"><ClipboardPen size={20} aria-hidden="true" /></span><span><span className="ek-first-job-number">1.</span> Lägg in jobbet</span></li>
        <li><span className="ek-first-job-icon"><Send size={20} aria-hidden="true" /></span><span><span className="ek-first-job-number">2.</span> Skicka till kunden</span></li>
        <li><span className="ek-first-job-icon"><Check size={20} aria-hidden="true" /></span><span><span className="ek-first-job-number">3.</span> Få klartecken</span></li>
      </ol>
      <button className="ha-primary" disabled={locked} onClick={() => setCreating(true)}><Plus size={18} aria-hidden="true" /> Skapa första jobbet</button>
      <p className="mt-3 text-sm text-muted-foreground">Du kan också prata in jobbet.</p>
    </section>}
    {app.native && jobs && jobs.length > 0 && (tab === "done" ? done.length === 0 : groups.every(group => group.rows.length === 0)) && <p className="ek-card mt-6 text-sm text-muted-foreground">{tab === "waiting" ? "Inga utkast, och inget väntar på kundens svar." : tab === "done" ? "Inga jobb är klara för fakturering än. Markera ett pågående jobb som klart när arbetet är utfört." : "Inga godkända jobb än. Skickade avtal finns under Offerter."}</p>}
    {groups.map(group => group.rows.length > 0 && <section key={group.title} className="mt-6" aria-label={group.title}>
      {(!app.native || tab !== "ongoing") && <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{group.title}</h2>}
      <ul className="space-y-2">{group.rows.map(job => <li key={job.id}><EkJobCard job={job} /></li>)}</ul>
    </section>)}
    {showDone && done.length > 0 && <EkInvoiceLists jobs={done} />}
  </EkShell>;
}
