import { randomUuid } from "@/lib/random-uuid";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Camera, Check, ChevronRight, Copy, FileText, Mail, MessageSquare, Plus, Share2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EkShell, EkStatusChip } from "@/components/entreprenadkoll/EkShell";
import { EkJobForm, EkPriceFields, priceValues, type EkJobValues, type EkPriceValues } from "@/components/entreprenadkoll/EkJobForm";
import { EkPdfDialog, EkQuotePreview, EkTermsLink } from "@/components/entreprenadkoll/EkQuotePreview";
import { buildEkBasisPdf, rotSubcontractorLine, type EkBasisRot } from "@/lib/ek-basis-pdf";
import { buildEkSummaryPdf, summaryAfterRot, summaryDelivery, summarySendLabel } from "@/lib/ek-customer-summary";
import { termsSummary, toWithdrawal, withdrawalLastDay, type EkQuote } from "@/lib/ek-quote-pdf";
import { rememberEkTerms, useEkAccount } from "@/components/entreprenadkoll/EkAccount";
import { ekDateTime, ekHead, requireEntreprenadkollPage } from "@/lib/entreprenadkoll-pages";
import { ekDate, EK_DEFAULT_MARKUP, customerUrl, formatKr, housingLines, invoiceBasis, isApproved, jobChip, maskPnr, priceDetail, priceHeadline, priceLine, rotLabel, timeLine, withJobTerms, type EkPriceModel } from "@/lib/ek-jobs";

import { customerDelivery, deliveryChannel, deliveryLabel, deliveryNote, type EkDelivery } from "@/lib/ek-delivery";
import { EkDeliveryChoice } from "@/components/entreprenadkoll/EkDeliveryChoice";
import { EkPhotos, removeEkPhotos } from "@/components/entreprenadkoll/EkPhotos";

/** Opens the customer's quote as a PDF, as one row in the job's list of choices. */
function JobQuoteRow({ quote }: { quote: EkQuote }) {
  const [open, setOpen] = useState(false);
  return <>
    <li><button type="button" className="ek-row" onClick={() => setOpen(true)}>Visa offert som PDF <ChevronRight size={18} className="shrink-0 text-muted-foreground" /></button></li>
    {quote.terms_version === "hf17" && <li><EkTermsLink className="ek-row" /></li>}
    {open && <EkQuotePreview quote={quote} open onOpenChange={setOpen} />}
  </>;
}

export const Route = createFileRoute("/jobb/$id")({
  ssr: false,
  head: () => ekHead("Jobb", "Avtal, tillägg, kundens klartecken och fakturaunderlag för ett jobb i Entreprenadkoll."),
  beforeLoad: async () => {
    requireEntreprenadkollPage();
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/logga-in" });
  },
  component: JobPage,
});

const MAX_RECEIPTS = 12;
const JOB_COLUMNS = "id, owner_id, firm_name, firm_org_nr, firm_logo_data, terms_version, customer_name, customer_phone, customer_email, address, housing_type, property_designation, apartment_no, brf_org_nr, brf_name, rot_eligible, rot_subcontractor_used, start_date, end_date, description, price_model, fixed_price, hourly_rate, material_price, other_price, other_label, material_markup_pct, status, token, sent_at, approved_at, total_hours, material_total, receipt_paths, photo_paths, invoiced_at, paid_at, payment_days, oral_change_limit, extra_terms, withdrawal, early_start_requested_at, firm_phone, firm_email, firm_address, firm_contact, warranty, insurance, terms_rev, quote_no";
const CHANGE_COLUMNS = "id, description, price_model, fixed_price, hourly_rate, material_price, other_price, other_label, material_markup_pct, status, token, sent_at, approved_at, created_at, photo_paths";

async function copyText(text: string, done: string) {
  try { await navigator.clipboard.writeText(text); toast.success(done); }
  catch { toast.error("Kunde inte kopiera. Markera och kopiera texten själv."); }
}

function JobPage() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const key = ["ek-job", id];
  const [preferred, setPreferred] = useState<EkDelivery>("sms");
  const [editing, setEditing] = useState(false);
  const [addingChange, setAddingChange] = useState(false);
  const account = useEkAccount();
  const openMessageRef = useRef<((kind: "avtal" | "tillagg", token: string) => void) | null>(null);
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const [job, changes, rot] = await Promise.all([
        supabase.from("ek_jobs").select(JOB_COLUMNS).eq("id", id).maybeSingle(),
        supabase.from("ek_changes").select(CHANGE_COLUMNS).eq("job_id", id).order("created_at").order("id"),
        supabase.from("ek_rot").select("housing_type, property_designation, brf_org_nr, apartment_no, person1_pnr, person2_pnr, share1").eq("job_id", id).maybeSingle(),
      ]);
      if (job.error) throw job.error;
      if (changes.error) throw changes.error;
      if (rot.error) throw rot.error;
      return job.data ? { job: job.data, changes: changes.data, rot: rot.data } : null;
    },
    // Kundens klartecken kommer utifrån: hämta om medan något väntar.
    refetchInterval: query => { const d = query.state.data; return d && (d.job.status === "skickat" || d.changes.some(c => c.status === "skickat")) ? 15000 : false; },
  });
  const refresh = async () => { await Promise.all([qc.invalidateQueries({ queryKey: key }), qc.invalidateQueries({ queryKey: ["ek-jobs"] })]); };
  // Databasens besked om avslutad provperiod visas som det är; övriga fel får ett allmänt besked.
  const fail = (error?: { message?: string }) => toast.error(error?.message?.startsWith("Provperioden") ? error.message : "Det gick inte att spara. Försök igen.");

  const updateJob = useMutation({
    mutationFn: async (patch: Partial<EkJobValues> & { status?: string; total_hours?: number | null; material_total?: number | null; receipt_paths?: string[]; photo_paths?: string[]; invoiced_at?: string | null; paid_at?: string | null; rot_subcontractor_used?: boolean | null }) => {
      const { error } = await supabase.from("ek_jobs").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh, onError: fail,
  });
  const removeJob = useMutation({
    mutationFn: async () => {
      // Jobbets foton tas bort ur lagringen tillsammans med jobbet.
      const files = data ? [...data.job.receipt_paths, ...data.job.photo_paths, ...data.changes.flatMap(change => change.photo_paths)] : [];
      const { error } = await supabase.from("ek_jobs").delete().eq("id", id);
      if (error) throw error;
      await removeEkPhotos(files);
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["ek-jobs"] }); void navigate({ to: "/jobb", replace: true }); },
    onError: fail,
  });
  const addChange = useMutation({
    // Tillägget sparas alltid först som utkast; går det inte att skicka finns det kvar att skicka från listan.
    mutationFn: async (input: { values: EkPriceValues; send: boolean; photos: string[] }) => {
      const { data: created, error } = await supabase.from("ek_changes").insert({ ...input.values, job_id: id, photo_paths: input.photos }).select("id, token").single();
      if (error) throw error;
      const sent = input.send && !(await supabase.from("ek_changes").update({ status: "skickat" }).eq("id", created.id)).error;
      return { token: created.token, sent, wanted: input.send };
    },
    onSuccess: async result => {
      setAddingChange(false);
      await refresh();
      if (result.sent) openMessageRef.current?.("tillagg", result.token);
      else if (result.wanted) toast.error("Tillägget är sparat som utkast men kunde inte skickas. Försök igen från listan.");
    },
    onError: fail,
  });
  const updateChange = useMutation({
    mutationFn: async (input: { changeId: string; status: string }) => { const { error } = await supabase.from("ek_changes").update({ status: input.status }).eq("id", input.changeId); if (error) throw error; },
    onSuccess: refresh, onError: fail,
  });
  const removeChange = useMutation({
    mutationFn: async (change: { id: string; photo_paths: string[] }) => {
      const { error } = await supabase.from("ek_changes").delete().eq("id", change.id);
      if (error) throw error;
      await removeEkPhotos(change.photo_paths);
    },
    onSuccess: refresh, onError: fail,
  });

  if (isLoading) return <EkShell back><p className="text-sm text-muted-foreground">Hämtar jobbet…</p></EkShell>;
  if (isError) return <EkShell back><div className="ek-card"><p className="text-sm">Jobbet kunde inte hämtas.</p><button className="ek-link" onClick={() => { void refetch(); }}>Försök igen</button></div></EkShell>;
  if (!data) return <EkShell back><div className="ek-card"><h1 className="text-xl font-semibold">Jobbet finns inte</h1><p className="mt-2 text-sm text-muted-foreground">Det kan ha tagits bort.</p></div></EkShell>;
  const { job, changes, rot } = data;
  const housing = { ...job, housing_type: job.housing_type === "lagenhet" ? "lagenhet" as const : "villa" as const, withdrawal: toWithdrawal(job.withdrawal) };

  if (editing) return <EkShell back hideBottomNav hideAccountNotice>
    <h1 className="mb-5 text-2xl font-semibold tracking-tight">Ändra jobbet</h1>
    <EkJobForm initial={{ ...housing, price_model: job.price_model as EkPriceModel }} voiceRef={job.id} savedTerms={account.data?.saved_extra_terms ?? ""} submitLabel="Spara" busy={updateJob.isPending}
      onSubmit={values => updateJob.mutate({ ...values, status: "utkast" }, { onSuccess: () => { setEditing(false); void rememberEkTerms(job.owner_id, values).then(() => qc.invalidateQueries({ queryKey: ["ek-account"] })); } })} onCancel={() => setEditing(false)} />
  </EkShell>;

  const channel = deliveryChannel(job, preferred);
  const openMessage = (kind: "avtal" | "tillagg", token: string) => {
    const delivery = customerDelivery(job, { kind, firmName: job.firm_name, customerName: job.customer_name, address: job.address, url: customerUrl(window.location.origin, token) }, channel);
    if (delivery.href) window.location.href = delivery.href;
    else void copyText(delivery.text, "Meddelandet är kopierat. Klistra in det till kunden.");
  };
  openMessageRef.current = openMessage;
  const sendLabel = deliveryLabel(channel);
  const SendIcon = channel === "email" ? Mail : channel === "sms" ? MessageSquare : Copy;


  const pending = job.status === "utkast" || job.status === "skickat";
  return <EkShell back hideBottomNav={addingChange}>
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
      <div className="min-w-0"><h1 className="truncate text-2xl font-semibold tracking-tight">{job.customer_name}</h1>{job.address && <p className="truncate text-sm text-muted-foreground">{job.address}</p>}</div>
      <EkStatusChip {...jobChip(job)} />
    </div>

    <section className="ek-card mt-4" aria-labelledby="ek-agreement">
      <h2 id="ek-agreement" className="text-xs font-semibold text-muted-foreground">Avtalet</h2>
      <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums">{priceHeadline(job)}</p>
      <p className="text-sm leading-relaxed text-muted-foreground">{priceDetail(job)}</p>
      <p className="mt-3 whitespace-pre-wrap border-t border-border pt-3 leading-relaxed">{job.description}</p>
      {(housingLines(housing).length > 0 || timeLine(job) || rotLabel(job.rot_eligible)) && <div className="mt-2 text-sm text-muted-foreground">{rotLabel(job.rot_eligible) && <p>{rotLabel(job.rot_eligible)}</p>}{housingLines(housing).map(line => <p key={line}>{line}</p>)}{timeLine(job) && <p>{timeLine(job)}</p>}</div>}
      {job.payment_days != null && <p className="mt-2 text-sm text-muted-foreground">{termsSummary(housing)}</p>}
      {job.status === "skickat" && <p role="status" className="mt-4 rounded-lg bg-muted p-3 text-sm">Skickat {ekDateTime(job.sent_at)}. Väntar på kundens klartecken.</p>}
      {isApproved(job.status) && <p role="status" className="mt-4 flex gap-2 rounded-lg p-3 text-sm font-semibold" style={{ background: "var(--ha-green-surface)" }}><Check size={18} className="shrink-0 text-success" /> Kundens klartecken {ekDateTime(job.approved_at)}</p>}
      {isApproved(job.status) && housing.withdrawal === "standard" && job.approved_at && <p className="mt-2 text-sm text-muted-foreground">{job.early_start_requested_at ? "Kunden har begärt att arbetet påbörjas under ångerfristen." : "Kunden har inte begärt start under ångerfristen."} Ångerfristen löper till och med {ekDate(withdrawalLastDay(job.approved_at))}.</p>}
      {(pending || changes.some(change => change.status === "utkast" || change.status === "skickat")) && <div className="mt-4 empty:hidden"><EkDeliveryChoice contact={job} value={channel} onChange={setPreferred} /></div>}
      {job.status === "utkast" && <div className="mt-3 space-y-2">
        <button className="ha-primary w-full" disabled={updateJob.isPending} onClick={() => updateJob.mutate({ status: "skickat" }, { onSuccess: () => openMessage("avtal", job.token) })}><SendIcon size={18} /> {sendLabel}</button>
        <p className="text-xs text-muted-foreground">{deliveryNote(channel)}</p>
      </div>}
      {job.status === "skickat" && <button className="ha-secondary mt-3 w-full" onClick={() => openMessage("avtal", job.token)}>Skicka igen</button>}
    </section>

    <ul className="ek-rows mt-3" aria-label="Mer för jobbet">
      <JobQuoteRow quote={housing} />
      {job.status === "skickat" && <li><button className="ek-row" onClick={() => { void copyText(customerUrl(window.location.origin, job.token), "Kundens länk är kopierad."); }}>Kopiera länk</button></li>}
      {job.status === "skickat" && channel === "email" && <li><button className="ek-row" onClick={() => { void copyText(customerDelivery(job, { kind: "avtal", firmName: job.firm_name, customerName: job.customer_name, address: job.address, url: customerUrl(window.location.origin, job.token) }, "email").text, "Mejltexten är kopierad. Klistra in den i ditt mejlprogram."); }}>Kopiera mejltext</button></li>}
      {pending && <li><button className="ek-row" onClick={() => setEditing(true)}>Ändra <ChevronRight size={18} className="shrink-0 text-muted-foreground" /></button></li>}
      {pending && <li><button className="ek-row text-destructive" onClick={() => { if (window.confirm(job.status === "skickat" ? "Ta bort jobbet? Kundens länk slutar gälla." : "Ta bort jobbet?")) removeJob.mutate(); }}>Ta bort</button></li>}
    </ul>

    {job.status !== "utkast" && <section className="mt-7" aria-labelledby="ek-changes">
      <div className="flex items-center justify-between gap-3">
        <h2 id="ek-changes" className="text-lg font-semibold">Tillägg</h2>
        {!addingChange && <button className={isApproved(job.status) ? "ha-primary" : "ha-secondary"} onClick={() => setAddingChange(true)}><Plus size={18} /> Nytt tillägg</button>}
      </div>
      {addingChange && <ChangeForm defaultRate={job.hourly_rate} defaultMarkup={job.material_markup_pct ?? (job.price_model === "lopande" ? 0 : EK_DEFAULT_MARKUP)} defaultModel={job.price_model as EkPriceModel} ownerId={job.owner_id} jobId={job.id} busy={addChange.isPending} sendLabel={sendLabel} onSubmit={(values, send, photos) => addChange.mutate({ values, send, photos })} onCancel={() => setAddingChange(false)} />}
      {changes.length === 0 && !addingChange && <p className="mt-2 text-sm text-muted-foreground">Blir det mer jobb än ni tänkt? Tala in eller skriv vad som tillkommer, skicka direkt och få kundens klartecken innan du börjar.</p>}
      <ul className="mt-3 space-y-2">{changes.map((change, index) => { const terms = withJobTerms(change, job); return <li key={change.id} className="ek-card">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3"><h3 className="font-semibold">Tillägg {index + 1}</h3><p className="text-sm font-semibold tabular-nums">{priceHeadline(terms)}</p></div>
        <p className="mt-1 whitespace-pre-wrap leading-relaxed">{change.description}</p>
        <p className="mt-1 text-sm text-muted-foreground">{priceDetail(terms)}</p>
        {change.photo_paths.length > 0 && <EkPhotos ownerId={job.owner_id} jobId={job.id} kind="ata" paths={change.photo_paths} name={`Foto på tillägg ${index + 1}`} />}
        <p role="status" className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1"><EkStatusChip status={change.status} /><span className="text-xs text-muted-foreground">{change.status === "skickat" ? `Skickat ${ekDateTime(change.sent_at)}` : change.status === "godkant" ? `Kundens klartecken ${ekDateTime(change.approved_at)}` : "Inte skickat"}</span></p>
        {change.status === "utkast" && <button className="ha-primary mt-3 w-full" disabled={updateChange.isPending} onClick={() => updateChange.mutate({ changeId: change.id, status: "skickat" }, { onSuccess: () => openMessage("tillagg", change.token) })}><SendIcon size={18} /> {sendLabel}</button>}
        {change.status !== "godkant" && <div className="ek-actions">
          {change.status === "skickat" && <button onClick={() => openMessage("tillagg", change.token)}>Skicka igen</button>}
          {change.status === "skickat" && <button onClick={() => { void copyText(customerUrl(window.location.origin, change.token), "Kundens länk är kopierad."); }}>Kopiera länk</button>}
          <button className="text-destructive" onClick={() => { if (window.confirm(change.status === "skickat" ? "Ta bort tillägget? Kundens länk slutar gälla." : "Ta bort tillägget?")) removeChange.mutate(change); }}>Ta bort</button>
        </div>}
      </li>; })}</ul>
    </section>}

    {isApproved(job.status) && <section className="mt-7" aria-labelledby="ek-job-photos">
      <h2 id="ek-job-photos" className="text-lg font-semibold">Foton från jobbet</h2>
      <div className="ek-card mt-3">
        <p className="text-sm leading-relaxed text-muted-foreground">Ta bilder före, under och efter arbetet, som stöd om något ifrågasätts senare. Bara du ser dem.</p>
        <EkPhotos ownerId={job.owner_id} jobId={job.id} kind="jobb" paths={job.photo_paths} name="Foto från jobbet" busy={updateJob.isPending} onChange={paths => updateJob.mutate({ photo_paths: paths })} />
      </div>
    </section>}

    {isApproved(job.status) && <Basis job={job} changes={changes} rot={rot} busy={updateJob.isPending} save={patch => updateJob.mutate(patch)} />}
  </EkShell>;
}

function ChangeForm({ ownerId, jobId, defaultRate, defaultMarkup, defaultModel, busy, sendLabel, onSubmit, onCancel }: { ownerId: string; jobId: string; defaultRate: number | null; defaultMarkup: number; defaultModel: EkPriceModel; busy: boolean; sendLabel: string; onSubmit: (values: EkPriceValues, send: boolean, photos: string[]) => void; onCancel: () => void }) {
  // Fotona laddas upp direkt och följer med tillägget när det sparas; avbryts tillägget tas de bort igen.
  const [photos, setPhotos] = useState<string[]>([]);
  const [values, setValues] = useState({ description: "", price_model: defaultModel, price: "", material: "", markup: String(defaultMarkup), rate: defaultRate != null ? String(defaultRate) : "" });
  const [error, setError] = useState<string | null>(null);
  const [voiceRef] = useState(() => randomUuid());
  function save(send: boolean) {
    const priced = priceValues(values);
    if (!priced) { setError("Fyll i vad som tillkommer och priset med siffror."); return; }
    setError(null); onSubmit(priced, send, photos);
  }
  function submit(e: FormEvent) { e.preventDefault(); save(true); }
  return <form onSubmit={submit} className="ek-card mt-3 space-y-4">
    <EkPriceFields values={values} onChange={patch => setValues(prev => ({ ...prev, ...patch }))} descriptionLabel="Vad tillkommer?" voiceRef={voiceRef} />
    <div>
      <p className="text-sm font-semibold">Foton till kunden</p>
      <p className="text-xs text-muted-foreground">Visa vad det gäller, till exempel skadan du hittat. Kunden ser bilderna i länken.</p>
      <EkPhotos ownerId={ownerId} jobId={jobId} kind="ata" paths={photos} name="Foto på tillägget" onChange={setPhotos} />
    </div>
    {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
    <div className="flex gap-3"><button type="button" className="ha-secondary" onClick={() => { void removeEkPhotos(photos); onCancel(); }}>Avbryt</button><button type="submit" className="ha-primary flex-1" disabled={busy}>{busy ? "Sparar…" : sendLabel}</button></div>
    <button type="button" className="ek-link" disabled={busy} onClick={() => save(false)}>Spara som utkast</button>
  </form>;
}

type JobRow = { id: string; owner_id: string; customer_phone: string; customer_email: string; firm_name: string; firm_org_nr: string; firm_logo_data: string; customer_name: string; address: string; housing_type: string; property_designation: string; apartment_no: string; brf_org_nr: string; brf_name: string; rot_eligible: boolean | null; rot_subcontractor_used: boolean | null; description: string; price_model: string; fixed_price: number | null; hourly_rate: number | null; other_price?: number | null; other_label?: string | null; material_price: number | null; material_markup_pct: number | null; status: string; approved_at: string | null; total_hours: number | null; material_total: number | null; receipt_paths: string[]; invoiced_at: string | null; paid_at: string | null };
type ChangeRow = { id: string; description: string; price_model: string; fixed_price: number | null; hourly_rate: number | null; other_price?: number | null; other_label?: string | null; material_price: number | null; material_markup_pct: number | null; status: string; approved_at: string | null };
type RotRow = EkBasisRot;

/** A receipt photo as a modest JPEG for the PDF, whatever format the phone saved; null when the browser cannot read it. */
async function receiptJpeg(url: string): Promise<Uint8Array | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const bitmap = await createImageBitmap(await response.blob());
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.fillStyle = "#ffffff"; context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
    const jpeg = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.8));
    return jpeg ? new Uint8Array(await jpeg.arrayBuffer()) : null;
  } catch { return null; }
}

const parseNumber = (value: string) => { const n = Number(value.replace(/\s/g, "").replace(",", ".")); return value.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : null; };

/** Fakturaunderlag: det kunden godkänt, totala timmar och material, kvittofoton och ROT-uppgifter. */
function Basis({ job, changes, rot, busy, save }: { job: JobRow; changes: ChangeRow[]; rot: RotRow; busy: boolean; save: (patch: { status?: string; total_hours?: number | null; material_total?: number | null; receipt_paths?: string[]; invoiced_at?: string | null; paid_at?: string | null; rot_subcontractor_used?: boolean | null }) => void }) {
  const [hours, setHours] = useState(job.total_hours != null ? String(job.total_hours).replace(".", ",") : "");
  const [material, setMaterial] = useState(job.material_total != null ? String(job.material_total) : "");
  const [uploading, setUploading] = useState(false);
  const [showRot, setShowRot] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [pdfPnr, setPdfPnr] = useState(true);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [summaryVia, setSummaryVia] = useState<EkDelivery>("sms");
  const file = useRef<HTMLInputElement>(null);
  const basis = invoiceBasis(job, changes, parseNumber(hours), parseNumber(material));
  const dirty = (parseNumber(hours) ?? null) !== (job.total_hours ?? null) || (parseNumber(material) != null ? Math.round(parseNumber(material) ?? 0) : null) !== (job.material_total ?? null);

  const { data: photos } = useQuery({
    queryKey: ["ek-receipts", job.id, job.receipt_paths.join("|")],
    enabled: job.receipt_paths.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("ek-receipts").createSignedUrls(job.receipt_paths, 3600);
      if (error) throw error;
      return data.flatMap(item => item.signedUrl && item.path ? [{ path: item.path, url: item.signedUrl }] : []);
    },
  });
  useEffect(() => { setHours(job.total_hours != null ? String(job.total_hours).replace(".", ",") : ""); setMaterial(job.material_total != null ? String(job.material_total) : ""); }, [job.total_hours, job.material_total]);

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;
    const room = MAX_RECEIPTS - job.receipt_paths.length;
    if (room <= 0) { toast.error(`Högst ${MAX_RECEIPTS} foton per jobb.`); return; }
    setUploading(true);
    const added: string[] = [];
    for (const item of Array.from(files).slice(0, room)) {
      const ext = (item.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${job.owner_id}/${job.id}/${randomUuid()}.${ext}`;
      const { error } = await supabase.storage.from("ek-receipts").upload(path, item, { contentType: item.type || "image/jpeg" });
      if (error) { toast.error("Ett foto kunde inte laddas upp. Högst 8 MB per bild."); continue; }
      added.push(path);
    }
    setUploading(false);
    if (file.current) file.current.value = "";
    if (added.length) save({ receipt_paths: [...job.receipt_paths, ...added] });
  }
  async function removePhoto(path: string) {
    await supabase.storage.from("ek-receipts").remove([path]);
    save({ receipt_paths: job.receipt_paths.filter(p => p !== path) });
  }

  const lines = [
    `Fakturaunderlag – ${job.customer_name}${job.address ? `, ${job.address}` : ""}`,
    ...housingLines({ ...job, housing_type: job.housing_type === "lagenhet" ? "lagenhet" : "villa" }),
    "",
    ...[{ label: "Avtal", item: job }, ...changes.map((change, index) => ({ label: `Tillägg ${index + 1}`, item: change }))].filter(row => isApproved(row.item.status))
      .map(row => `${row.label} (godkänt ${ekDateTime(row.item.approved_at)}): ${row.item.description}\n${priceLine(withJobTerms(row.item, job))}`),
    "",
    ...(basis.hasRunning ? [`Arbetade timmar: ${hours || "ej ifyllt"}${basis.labour != null && basis.hourlyRate != null ? ` × ${formatKr(basis.hourlyRate)} = ${formatKr(basis.labour)}` : ""}`, `Material enligt inköpsunderlag: ${formatKr(basis.material)} (${job.receipt_paths.length} foton)`, ...(basis.materialMarkup == null ? ["Materialpåslag: olika påslag är godkända, räkna påslaget per del"] : basis.markupPct ? [`Materialpåslag ${basis.markupPct} %: ${formatKr(basis.materialMarkup)}`] : [])] : []),
    ...(basis.fixedTotal > 0 ? [`Fasta priser: ${formatKr(basis.fixedTotal)}${basis.fixedMaterial > 0 ? ` (varav arbete ${formatKr(basis.fixedTotal - basis.fixedMaterial - basis.fixedOther)} och material ${formatKr(basis.fixedMaterial)})` : ""}`] : []),
    ...(basis.fixedOther > 0 ? [`Övriga kostnader (ej ROT): ${formatKr(basis.fixedOther)}`] : []),
    basis.total != null ? `Summa inkl. moms: ${formatKr(basis.total)}` : basis.labour == null ? "Summa: fyll i arbetade timmar" : "Summa: räkna materialpåslaget per del",
    ...(job.rot_eligible !== false ? ["", rotSubcontractorLine(job.rot_subcontractor_used)] : []),
    ...(rot ? ["", "ROT-uppgifter finns sparade i Entreprenadkoll."] : []),
  ];
  const text = lines.join("\n");
  async function share() {
    if (navigator.share) { try { await navigator.share({ title: `Fakturaunderlag – ${job.customer_name}`, text }); return; } catch { /* avbrutet: kopiera i stället */ } }
    await copyText(text, "Underlaget är kopierat.");
  }

  async function buildPdf() {
    // Länkarna till fotona hämtas på nytt, så att PDF:en går att skapa även när sidan har stått öppen länge.
    const signed = job.receipt_paths.length > 0 ? (await supabase.storage.from("ek-receipts").createSignedUrls(job.receipt_paths, 600)).data ?? [] : [];
    const jpegs: Uint8Array[] = [];
    for (const item of signed) { const jpeg = item.signedUrl ? await receiptJpeg(item.signedUrl) : null; if (jpeg) jpegs.push(jpeg); }
    return buildEkBasisPdf({ job: { ...job, housing_type: job.housing_type === "lagenhet" ? "lagenhet" : "villa" }, changes, basis, hours: parseNumber(hours), rot, showPnr: pdfPnr, receiptCount: job.receipt_paths.length, when: ekDateTime }, jpegs);
  }

  const summaryDoc = { job: { ...job, housing_type: job.housing_type === "lagenhet" ? "lagenhet" as const : "villa" as const }, changes, basis, hours: parseNumber(hours), when: ekDateTime };
  const summaryChannel = deliveryChannel(job, summaryVia);
  function sendSummary() {
    if (basis.total == null) return;
    const delivery = summaryDelivery(job, { firmName: job.firm_name, customerName: job.customer_name, address: job.address, total: basis.total, toPay: summaryAfterRot(summaryDoc), changeCount: changes.filter(change => isApproved(change.status)).length }, summaryChannel);
    if (delivery.href) window.location.href = delivery.href;
    else void copyText(delivery.text, "Meddelandet är kopierat. Klistra in det till kunden.");
  }

  return <section className="mt-6" aria-labelledby="ek-basis">
    <h2 id="ek-basis" className="text-lg font-semibold">Fakturaunderlag</h2>
    <div className="ek-card mt-3 space-y-4">
      {basis.hasRunning && <>
        <div className="grid grid-cols-2 gap-3">
          <label className="ek-field">Arbetade timmar<input inputMode="decimal" value={hours} onChange={e => setHours(e.target.value)} placeholder="14" /></label>
          <label className="ek-field">Material enligt kvitto, kr inkl. moms<input inputMode="numeric" value={material} onChange={e => setMaterial(e.target.value)} placeholder="3 450" /></label>
        </div>
        {dirty && <button className="ha-secondary w-full" disabled={busy} onClick={() => { const m = parseNumber(material); save({ total_hours: parseNumber(hours), material_total: m != null ? Math.round(m) : null }); }}>Spara timmar och material</button>}
      </>}
      <div>
        <p className="text-sm font-semibold">Foton på kvitton och inköpsunderlag</p>
        {photos && photos.length > 0 && <ul className="mt-2 grid grid-cols-3 gap-2">{photos.map((photo, index) => <li key={photo.path} className="relative">
          <a href={photo.url} target="_blank" rel="noreferrer"><img src={photo.url} alt={`Kvittofoto ${index + 1}`} loading="lazy" className="aspect-square w-full rounded-lg border border-border object-cover" /></a>
          <button aria-label={`Ta bort kvittofoto ${index + 1}`} className="absolute right-1 top-1 flex size-8 items-center justify-center rounded-full bg-background" onClick={() => { void removePhoto(photo.path); }}><X size={16} /></button>
        </li>)}</ul>}
        <input ref={file} type="file" accept="image/*" multiple className="sr-only" id="ek-receipt-file" onChange={e => { void upload(e.target.files); }} />
        <label htmlFor="ek-receipt-file" className="ha-secondary mt-2 w-full cursor-pointer"><Camera size={18} /> {uploading ? "Laddar upp…" : "Lägg till foto"}</label>
      </div>
      <dl className="space-y-2 border-t border-border pt-4 text-sm">
        {basis.fixedOther > 0 && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Övriga kostnader (ej ROT)</dt><dd className="font-semibold">{formatKr(basis.fixedOther)}</dd></div>}
        {basis.fixedTotal > 0 && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Godkända fasta priser{basis.fixedMaterial > 0 ? `, varav material ${formatKr(basis.fixedMaterial)}` : ""}</dt><dd className="font-semibold">{formatKr(basis.fixedTotal)}</dd></div>}
        {basis.hasRunning && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Arbete{basis.hourlyRate != null ? `, ${formatKr(basis.hourlyRate)}/timme` : ""}</dt><dd className="font-semibold">{basis.labour != null ? formatKr(basis.labour) : "Fyll i timmar"}</dd></div>}
        {basis.hasRunning && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Material enligt kvitto</dt><dd className="font-semibold">{formatKr(basis.material)}</dd></div>}
        {basis.hasRunning && basis.materialMarkup == null && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Materialpåslag</dt><dd className="font-semibold">Olika påslag godkända</dd></div>}
        {basis.hasRunning && basis.materialMarkup != null && !!basis.markupPct && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Materialpåslag {basis.markupPct} %</dt><dd className="font-semibold">{formatKr(basis.materialMarkup)}</dd></div>}
        <div className="flex justify-between gap-3 border-t border-border pt-2 text-base"><dt className="font-semibold">Summa inkl. moms</dt><dd className="font-semibold">{basis.total != null ? formatKr(basis.total) : "–"}</dd></div>
      </dl>
      <p className="text-xs text-muted-foreground">Bara det kunden har godkänt räknas med. ROT gäller bara arbetet, aldrig material eller påslag. Fakturan gör du i ditt bokföringsprogram.</p>
    </div>

    <div className="ek-card mt-3">
      <h3 className="text-sm font-semibold">ROT-uppgifter</h3>
      {job.rot_eligible === false ? <p className="mt-2 text-sm text-muted-foreground">Jobbet är angett utan ROT-avdrag i avtalet.</p> : rot ? <>
        <dl className="mt-2 space-y-1 text-sm">
          {rot.housing_type === "villa" ? <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Fastighetsbeteckning</dt><dd>{rot.property_designation}</dd></div>
            : <><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Föreningens org.nr</dt><dd>{rot.brf_org_nr}</dd></div><div className="flex justify-between gap-3"><dt className="text-muted-foreground">Lägenhetsnummer</dt><dd>{rot.apartment_no}</dd></div></>}
          <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Person 1{rot.person2_pnr ? `, ${rot.share1} %` : ""}</dt><dd>{showRot ? rot.person1_pnr : maskPnr(rot.person1_pnr)}</dd></div>
          {rot.person2_pnr && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Person 2, {100 - rot.share1} %</dt><dd>{showRot ? rot.person2_pnr : maskPnr(rot.person2_pnr)}</dd></div>}
        </dl>
        <button className="ek-link" onClick={() => setShowRot(v => !v)}>{showRot ? "Dölj personnummer" : "Visa personnummer"}</button>
      </> : <p className="mt-2 text-sm text-muted-foreground">Kunden har inte lämnat några ROT-uppgifter. Det görs via samma länk som avtalet.</p>}
      {job.rot_eligible !== false && <fieldset className="mt-3 border-t border-border pt-3">
        <legend className="text-sm font-semibold">Har underentreprenör eller bemanningsföretag anlitats?</legend>
        <div className="mt-2 flex gap-6" role="group" aria-label="Underentreprenör eller bemanningsföretag">
          {[true, false].map(value => <label key={String(value)} className="flex min-h-11 items-center gap-2 text-sm"><input type="radio" name={`ek-subcontractor-${job.id}`} className="size-5" checked={job.rot_subcontractor_used === value} disabled={busy} onChange={() => save({ rot_subcontractor_used: value })} />{value ? "Ja" : "Nej"}</label>)}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Följer med i underlaget. Uppgiften behövs vid ROT-ansökan från 1 januari 2027. Ansökan och intygandet gör du hos Skatteverket.</p>
        {job.rot_subcontractor_used == null && <p className="mt-1 text-xs text-muted-foreground">Inte besvarat ännu – välj Ja eller Nej.</p>}
      </fieldset>}
    </div>

    <div className="mt-4 space-y-2">
      <button className="ha-secondary w-full" onClick={() => setPdfOpen(true)}><FileText size={18} /> Fakturaunderlag som PDF</button>
      {rot && <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="size-5" checked={pdfPnr} onChange={e => setPdfPnr(e.target.checked)} /> Ta med personnummer för ROT i PDF:en</label>}
      {pdfOpen && <EkPdfDialog open onOpenChange={setPdfOpen} build={buildPdf} title="Fakturaunderlag" description="Godkänt avtal och tillägg, timmar, material, ROT-uppgifter och kvittofoton. Fakturan gör du i ditt bokföringsprogram." filename="fakturaunderlag.pdf" pageLabel="Fakturaunderlag" />}
      <button className="ek-link" onClick={() => { void share(); }}><Share2 size={15} /> Dela som text</button>
      {basis.total != null && <div className="ek-card space-y-2" role="group" aria-label="Sammanställning till kund">
        <h3 className="text-sm font-semibold">Sammanställning till kund</h3>
        <p className="text-xs text-muted-foreground">Frivilligt. Avtal, godkända tillägg och slutsumma – utan kvitton och personnummer.</p>
        <div className="empty:hidden"><EkDeliveryChoice contact={job} value={summaryChannel} onChange={setSummaryVia} /></div>
        <div className="grid grid-cols-2 gap-2">
          <button className="ha-secondary" onClick={() => setSummaryOpen(true)}><FileText size={18} /> Visa PDF</button>
          <button className="ha-secondary" onClick={sendSummary}>{summarySendLabel(summaryChannel)}</button>
        </div>
        {summaryOpen && <EkPdfDialog open onOpenChange={setSummaryOpen} build={() => buildEkSummaryPdf(summaryDoc)} title="Sammanställning till kund" description="Det kunden har godkänt och slutsumman. Fakturan gör du i ditt bokföringsprogram." filename="sammanstallning.pdf" pageLabel="Sammanställning" />}
      </div>}
      {job.status === "godkant"
        ? <button className="ha-primary w-full" disabled={busy} onClick={() => save({ status: "klart" })}><Check size={18} /> Jobbet är klart för fakturering</button>
        : <div className="ek-card" role="group" aria-label="Fakturering">
            <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" className="size-5" checked={!!job.invoiced_at} disabled={busy} onChange={e => save(e.target.checked ? { invoiced_at: new Date().toISOString() } : { invoiced_at: null, paid_at: null })} /> Fakturerat{job.invoiced_at && <span className="font-normal text-muted-foreground">{ekDateTime(job.invoiced_at)}</span>}</label>
            <label className="flex min-h-11 items-center gap-3 border-t border-border text-sm font-semibold"><input type="checkbox" className="size-5" checked={!!job.paid_at} disabled={busy} onChange={e => { const now = new Date().toISOString(); save(e.target.checked ? { paid_at: now, ...(job.invoiced_at ? {} : { invoiced_at: now }) } : { paid_at: null }); }} /> Betalt{job.paid_at && <span className="font-normal text-muted-foreground">{ekDateTime(job.paid_at)}</span>}</label>
            <p className="mt-1 text-xs text-muted-foreground">Dina egna markeringar. Fakturan och betalningen sköter du i ditt bokföringsprogram.</p>
          </div>}
      {job.status === "klart" && !job.invoiced_at && <button className="ek-link" disabled={busy} onClick={() => save({ status: "godkant" })}>Jobbet pågår fortfarande</button>}
    </div>
  </section>;
}
