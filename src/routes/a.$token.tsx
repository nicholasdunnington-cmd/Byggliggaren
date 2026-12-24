import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Check, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { EkLogo, EkWebFooter } from "@/components/entreprenadkoll/EkShell";
import { ekDateTime, ekHead, requireEntreprenadkollPage } from "@/lib/entreprenadkoll-pages";
import { ROT_ESTIMATE_NOTE, ekDate, formatKr, formatPnrInput, normalizePnr, pnrLooksWrong, priceLine, rotEstimate, rotHourlyRate, rotNotice, rotPriceNote, timeLine, type EkHousing } from "@/lib/ek-jobs";
import { EkText } from "@/components/entreprenadkoll/EkText";
import { EkQuotePreview, EkTermsLink } from "@/components/entreprenadkoll/EkQuotePreview";
import { asksEarlyStart, EK_EARLY_START_TEXT, firmContactLines, quoteMetaLines, quoteTerms, timeLines, toWithdrawal, withdrawalLastDay, type EkFirmContact, type EkJobTerms } from "@/lib/ek-quote-pdf";
import { notifyEkApproval } from "@/lib/ek-approval-notice.functions";
import { getEkChangePhotos } from "@/lib/ek-photos.functions";
import { useServerFn } from "@tanstack/react-start";

export const Route = createFileRoute("/a/$token")({
  ssr: false,
  head: () => ekHead("Läs och godkänn", "Läs vad din hantverkare har skickat och lämna ditt klartecken."),
  beforeLoad: () => requireEntreprenadkollPage(),
  component: CustomerPage,
});

type View = EkHousing & { firm_logo_data: string; terms_version: string; start_date: string | null; end_date: string | null; kind: "avtal" | "tillagg"; firm_name: string; firm_org_nr: string; customer_name: string; address: string; description: string; price_model: string; fixed_price: number | null; hourly_rate: number | null; other_price: number | null; other_label: string; material_price: number | null; material_markup_pct: number | null; status: string; approved_at: string | null; job_description: string | null; rot_saved: boolean; rot_eligible: boolean | null; early_start_requested_at: string | null; quote_no: number | null; terms_rev: number | null; sent_at: string | null } & EkJobTerms & EkFirmContact;

function toView(value: unknown): View | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (typeof v["description"] !== "string" || typeof v["status"] !== "string") return null;
  const num = (x: unknown) => typeof x === "number" ? x : null;
  const str = (x: unknown) => typeof x === "string" ? x : "";
  return { firm_logo_data: str(v["firm_logo_data"]), terms_version: str(v["terms_version"]), housing_type: v["housing_type"] === "lagenhet" ? "lagenhet" : "villa", property_designation: str(v["property_designation"]), apartment_no: str(v["apartment_no"]), brf_org_nr: str(v["brf_org_nr"]), brf_name: str(v["brf_name"]), start_date: str(v["start_date"]) || null, end_date: str(v["end_date"]) || null, kind: v["kind"] === "tillagg" ? "tillagg" : "avtal", firm_name: str(v["firm_name"]), firm_org_nr: str(v["firm_org_nr"]), customer_name: str(v["customer_name"]), address: str(v["address"]), description: v["description"], price_model: str(v["price_model"]), fixed_price: num(v["fixed_price"]), hourly_rate: num(v["hourly_rate"]), other_price: num(v["other_price"]), other_label: str(v["other_label"]), material_price: num(v["material_price"]), material_markup_pct: num(v["material_markup_pct"]), status: v["status"], approved_at: typeof v["approved_at"] === "string" ? v["approved_at"] : null, job_description: typeof v["job_description"] === "string" ? v["job_description"] : null, rot_saved: v["rot_saved"] === true, rot_eligible: typeof v["rot_eligible"] === "boolean" ? v["rot_eligible"] : null, payment_days: num(v["payment_days"]), oral_change_limit: num(v["oral_change_limit"]), extra_terms: str(v["extra_terms"]), withdrawal: toWithdrawal(v["withdrawal"]), early_start_requested_at: str(v["early_start_requested_at"]) || null, quote_no: num(v["quote_no"]), terms_rev: num(v["terms_rev"]), sent_at: str(v["sent_at"]) || null, warranty: str(v["warranty"]), insurance: str(v["insurance"]), firm_phone: str(v["firm_phone"]), firm_email: str(v["firm_email"]), firm_address: str(v["firm_address"]), firm_contact: str(v["firm_contact"]) };
}

function CustomerPage() {
  const [pdfOpen, setPdfOpen] = useState(false);
  const { token } = Route.useParams();
  const qc = useQueryClient();
  const key = ["ek-public", token];
  const { data: view, isLoading, isError } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("ek_public_view", { _token: token });
      if (error) throw error;
      return toView(data);
    },
  });
  const notify = useServerFn(notifyEkApproval);
  const loadPhotos = useServerFn(getEkChangePhotos);
  // Foton hör bara till tillägg; länkarna är kortlivade och hämtas därför för varje besök.
  const { data: photos } = useQuery({ queryKey: ["ek-public-photos", token], enabled: view?.kind === "tillagg", staleTime: 30 * 60 * 1000, queryFn: async () => (await loadPhotos({ data: { token } })).urls });
  // Sant bara i det besök där kunden själv godkände: då visas ROT-frågan direkt, i blickfånget.
  const [justApproved, setJustApproved] = useState(false);
  const [earlyStart, setEarlyStart] = useState(false);
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" }).format(new Date());
  const approve = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("ek_public_approve", { _token: token, _early_start: earlyStart });
      if (error) throw error;
      // Finish both email attempts before this approval request ends; mail failure never undoes the approval.
      await notify({ data: { token } }).catch(() => undefined);
      return toView(data);
    },
    onSuccess: data => {
      qc.setQueryData(key, data);
      setJustApproved(true);
    },
  });

  return <div className="ha-theme ek-app flex min-h-screen flex-col bg-background text-foreground">
    <header className="ha-header"><div className="mx-auto flex min-h-16 max-w-xl items-center px-4 py-3"><EkLogo /></div></header>
    <main className="mx-auto w-full max-w-xl flex-1 px-4 pb-16 pt-6">
      {isLoading && <p className="text-sm text-muted-foreground">Hämtar…</p>}
      {(isError || (!isLoading && !view)) && <div className="ek-card"><h1 className="text-xl font-semibold">Länken gäller inte</h1><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Den här länken finns inte längre eller har ändrats. Be din hantverkare skicka en ny.</p></div>}
      {view && <>
        {view.firm_logo_data && <img src={view.firm_logo_data} alt={`${view.firm_name || "Hantverkarens"} logotyp`} className="mb-4 max-h-20 max-w-full object-contain" />}
        <p className="text-sm text-muted-foreground">{view.firm_name || "Din hantverkare"}{view.firm_name && view.firm_org_nr ? ` (org.nr ${view.firm_org_nr})` : ""} har skickat {view.kind === "avtal" ? "ett avtal" : "ett tillägg"}{view.customer_name ? ` till ${view.customer_name}` : ""}.</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">{view.kind === "avtal" ? "Avtal om arbete" : "Tillägg till jobbet"}</h1>
        {quoteMetaLines(view, today).length > 0 && <p className="mt-1 text-sm text-muted-foreground">{quoteMetaLines(view, today).join(" · ")}</p>}
        <button type="button" className="ek-link mt-2" onClick={() => setPdfOpen(true)}>Visa offert som PDF</button>
        {pdfOpen && <EkQuotePreview quote={view} open={pdfOpen} onOpenChange={setPdfOpen} />}
        {view.terms_version === "hf17" && <div className="mt-2"><EkTermsLink /></div>}
        <dl className="ek-quote-parties" aria-label="Offertens parter">
          <div><dt>Säljare</dt><dd>{view.firm_name || "Din hantverkare"}</dd>{view.firm_org_nr && <dd className="text-xs font-normal text-muted-foreground">Org.nr {view.firm_org_nr}</dd>}{firmContactLines(view).map(line => <dd key={line} className="text-xs font-normal text-muted-foreground">{line}</dd>)}</div>
          <div><dt>Köpare</dt><dd>{view.customer_name || "Ej angivet"}</dd></div>
        </dl>
        <div className="ek-card ek-customer-doc mt-5">
          {view.address && <section><h2>Adress</h2><p>{view.address}</p></section>}
          {view.housing_type === "villa" ? view.property_designation && <section><h2>Fastighetsbeteckning</h2><p>{view.property_designation}</p></section> : <>{view.apartment_no && <section><h2>Lägenhetsnummer</h2><p>{view.apartment_no}</p></section>}{(view.brf_name || view.brf_org_nr) && <section><h2>{view.brf_name ? "Bostadsrättsförening" : "Föreningens organisationsnummer"}</h2><p>{view.brf_name}{view.brf_name && view.brf_org_nr ? ` (org.nr ${view.brf_org_nr})` : view.brf_org_nr}</p></section>}</>}
          {view.job_description && <section><h2>Gäller jobbet</h2><EkText text={view.job_description} className="text-sm text-muted-foreground" /></section>}
          <section><h2>{view.kind === "avtal" ? "Det här ska göras" : "Det här tillkommer"}</h2><EkText text={view.description} />
            {photos && photos.length > 0 && <ul className="mt-3 grid grid-cols-2 gap-2" aria-label="Foton från hantverkaren">{photos.map((url, index) => <li key={url}><a href={url} target="_blank" rel="noreferrer"><img src={url} alt={`Foto ${index + 1} från hantverkaren`} loading="lazy" className="aspect-square w-full rounded-lg border border-border object-cover" /></a></li>)}</ul>}</section>
          {timeLine(view) && <section><h2>Tidsram</h2>{timeLines(view).map((line, index) => <p key={line} className={index ? "mt-1 text-sm text-muted-foreground" : undefined}>{line}</p>)}</section>}
          <section><h2>Pris</h2><PriceBlock view={view} /></section>
          {view.kind === "avtal" && rotNotice(view.rot_eligible).length > 0 && <section><h2>ROT-avdrag</h2><div className="space-y-2 text-sm leading-relaxed">{rotNotice(view.rot_eligible).map(line => <p key={line}>{line}</p>)}</div></section>}
        </div>
        {quoteTerms(view).length > 0 && <div className="ek-card ek-customer-doc mt-3" aria-label="Villkor">
          {quoteTerms(view).map(term => { const title = term.title.replace(/^[A-Z]\. /, ""); return term.title === "Ångerblankett"
            ? <details key={term.title}><summary>{title}</summary><EkText text={term.text} className="mt-2 text-sm" /></details>
            : <section key={term.title}><h2>{title}</h2><EkText text={term.text} className="text-sm" /></section>; })}
        </div>}
        {view.status === "skickat"
          ? <div className="mt-5">
              {/* Frivilligt och aldrig förkryssat: kunden måste själv begära att arbetet påbörjas under ångerfristen. */}
              {asksEarlyStart(view, today) && <label className="mb-3 flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
                <input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={earlyStart} onChange={e => setEarlyStart(e.target.checked)} />
                <span><span className="font-semibold text-foreground">Tidig start, frivilligt.</span> {EK_EARLY_START_TEXT}</span>
              </label>}
              <button className="ha-primary w-full" disabled={approve.isPending} onClick={() => approve.mutate()}>{approve.isPending ? "Sparar…" : view.kind === "avtal" ? "Godkänn avtalet" : "Godkänn tillägget"}</button>
              {approve.isError && <p role="alert" className="mt-3 text-sm font-semibold text-destructive">Det gick inte att spara. Försök igen.</p>}
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">När du godkänner sparas texten ovan tillsammans med tidpunkten. Stämmer något inte? Hör av dig till {view.firm_name || "hantverkaren"} innan du godkänner.</p>
              {view.kind === "avtal" && view.rot_eligible !== false && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Vill du använda ROT-avdrag lämnar du personnummer här på sidan direkt efter godkännandet.</p>}
            </div>
          : <div role="status" className="mt-5 flex gap-3 rounded-xl p-4" style={{ background: "var(--ha-green-surface)" }}>
              <Check size={22} className="shrink-0 text-success" />
              <div><p className="font-semibold">Godkänt{view.approved_at ? ` ${ekDateTime(view.approved_at)}` : ""}</p><p className="mt-1 text-sm text-muted-foreground">{view.firm_name || "Hantverkaren"} ser ditt klartecken direkt.</p>
                {view.kind === "avtal" && view.withdrawal === "standard" && view.approved_at && <p className="mt-1 text-sm text-muted-foreground">{view.early_start_requested_at ? "Du har begärt att arbetet påbörjas innan ångerfristen har gått ut. " : ""}Du kan ångra avtalet till och med {ekDate(withdrawalLastDay(view.approved_at))}; ångerblanketten finns i offerten.</p>}</div>
            </div>}
        {view.kind === "avtal" && view.status !== "skickat" && view.rot_eligible !== false && <RotForm token={token} saved={view.rot_saved} initial={view} focus={justApproved} onSaved={() => { void qc.invalidateQueries({ queryKey: key }); }} />}
      </>}
    </main>
    <EkWebFooter className="max-w-xl" />
  </div>;
}

/** The price as a small specification: what it costs, and with ROT what is left to pay after the preliminary deduction. */
function PriceBlock({ view }: { view: View }) {
  const estimate = rotEstimate(view);
  const hourly = rotHourlyRate(view);
  const note = rotPriceNote(view.rot_eligible);
  const fixed = view.price_model === "fast" && view.fixed_price != null ? view.fixed_price : null;
  const material = view.material_price ?? 0;
  const other = view.other_price ?? 0;
  return <>
    {fixed != null
      ? <dl className="ek-price-spec">
          {(material > 0 || other > 0) && <><div><dt>Arbete inkl. moms</dt><dd>{formatKr(fixed - material - other)}</dd></div><div><dt>Material inkl. moms</dt><dd>{formatKr(material)}</dd></div></>}
          {other > 0 && <div><dt>{view.other_label || "Övrigt"} inkl. moms</dt><dd>{formatKr(other)}</dd></div>}
          <div data-total><dt>Fast pris inkl. moms</dt><dd>{formatKr(fixed)}</dd></div>
          {estimate && <><div><dt>Preliminärt ROT-avdrag</dt><dd>− {formatKr(estimate.deduction)}</dd></div>
            <div data-to-pay><dt>Att betala efter ROT-avdrag</dt><dd>{formatKr(estimate.toPay)}</dd></div></>}
        </dl>
      : <><p className="font-semibold leading-relaxed">{priceLine(view)}</p>
          {hourly != null && <dl className="ek-price-spec mt-2"><div data-to-pay><dt>Timpris efter preliminärt ROT-avdrag</dt><dd>{formatKr(hourly)}/timme</dd></div></dl>}</>}
    {note && <p className="mt-2 text-sm text-muted-foreground">{note}</p>}
    {(estimate || hourly != null) && <p className="mt-1 text-sm text-muted-foreground">{ROT_ESTIMATE_NOTE}</p>}
  </>;
}

function RotForm({ token, saved, initial, focus, onSaved }: { token: string; saved: boolean; initial: EkHousing; focus: boolean; onSaved: () => void }) {
  // Utan sparade uppgifter är formuläret öppet från början, så att ROT inte blir något kunden måste leta efter.
  const [open, setOpen] = useState(!saved);
  const known = initial.housing_type === "villa" ? !!initial.property_designation.trim() : !!initial.brf_org_nr.trim() && !!initial.apartment_no.trim();
  // Bostadsuppgifter som hantverkaren redan fyllt i visas som en rad; kunden ändrar dem bara om något är fel.
  const [editHousing, setEditHousing] = useState(!known);
  const section = useRef<HTMLElement>(null);
  useEffect(() => { if (focus && typeof section.current?.scrollIntoView === "function") section.current.scrollIntoView({ behavior: "smooth", block: "start" }); }, [focus]);
  const [housing, setHousing] = useState<"villa" | "brf">(initial.housing_type === "lagenhet" ? "brf" : "villa");
  const [property, setProperty] = useState(initial.property_designation);
  const [brfOrg, setBrfOrg] = useState(initial.brf_org_nr);
  const [apartment, setApartment] = useState(initial.apartment_no);
  const [pnr1, setPnr1] = useState("");
  const [two, setTwo] = useState(false);
  const [pnr2, setPnr2] = useState("");
  const [share, setShare] = useState("50");
  const [error, setError] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: async (input: { pnr1: string; pnr2: string; share1: number }) => {
      const { data, error: failure } = await supabase.rpc("ek_public_rot", { _token: token, _housing: housing, _property: housing === "villa" ? property.trim() : "", _brf_org_nr: housing === "brf" ? brfOrg.trim() : "", _apartment: housing === "brf" ? apartment.trim() : "", _pnr1: input.pnr1, _pnr2: input.pnr2, _share1: input.share1 });
      if (failure || data !== true) throw failure ?? new Error("not saved");
    },
    onSuccess: () => { setOpen(false); onSaved(); },
    onError: () => setError("Uppgifterna kunde inte sparas. Försök igen."),
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    const first = normalizePnr(pnr1);
    const second = two ? normalizePnr(pnr2) : "";
    const share1 = Math.round(Number(share));
    if (!first || second === null) { setError("Kontrollera personnumret. Skriv siffrorna i ÅÅÅÅMMDD-NNNN, bindestrecket läggs till av sig självt."); return; }
    if (two && !(share1 >= 1 && share1 <= 99)) { setError("Ange hur stor del den första personen tar, 1–99 procent."); return; }
    if (housing === "villa" ? !property.trim() : !brfOrg.trim() || !apartment.trim()) { setEditHousing(true); setError(housing === "villa" ? "Fyll i fastighetsbeteckningen." : "Fyll i föreningens organisationsnummer och lägenhetsnummer."); return; }
    setError(null);
    save.mutate({ pnr1: first, pnr2: second ?? "", share1: two ? share1 : 100 });
  }
  return <section ref={section} className="ek-card mt-5 scroll-mt-4" aria-labelledby="rot-title">
    <h2 id="rot-title" className="text-lg font-semibold">ROT-avdrag</h2>
    {saved && !open
      ? <><p className="mt-2 flex gap-2 text-sm"><Check size={18} className="shrink-0 text-success" /> Dina ROT-uppgifter är sparade.</p><button className="ek-link" onClick={() => setOpen(true)}>Ändra uppgifterna</button></>
      : !open
        ? <><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Vill du använda ROT-avdrag? Lämna uppgifterna här, så får hantverkaren med dem i underlaget. Det är frivilligt.</p><button className="ha-secondary mt-3" onClick={() => setOpen(true)}>Lämna ROT-uppgifter</button></>
        : <form onSubmit={submit} className="mt-3 space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">Vill du använda ROT-avdrag? Fyll i personnummer, så får hantverkaren med det i underlaget. Det är frivilligt.</p>
            {!editHousing && <p className="text-sm">{housing === "villa" ? `Fastighetsbeteckning: ${property}` : `Bostadsrätt: föreningens org.nr ${brfOrg}, lägenhet ${apartment}`} <button type="button" className="ek-link" onClick={() => setEditHousing(true)}>Ändra</button></p>}
            {editHousing && <><div className="ha-price-choice" role="group" aria-label="Bostadstyp">
              <button type="button" className={housing === "villa" ? "ha-primary" : "ha-secondary"} aria-pressed={housing === "villa"} onClick={() => setHousing("villa")}>Villa / hus</button>
              <button type="button" className={housing === "brf" ? "ha-primary" : "ha-secondary"} aria-pressed={housing === "brf"} onClick={() => setHousing("brf")}>Bostadsrätt</button>
            </div>
            {housing === "villa"
              ? <label className="ek-field">Fastighetsbeteckning<input maxLength={120} value={property} onChange={e => setProperty(e.target.value)} placeholder="Nacka Sicklaön 1:24" /></label>
              : <><label className="ek-field">Föreningens organisationsnummer<input maxLength={20} inputMode="numeric" value={brfOrg} onChange={e => setBrfOrg(e.target.value)} placeholder="769600-0000" /></label>
                  <label className="ek-field">Lägenhetsnummer<input maxLength={20} value={apartment} onChange={e => setApartment(e.target.value)} placeholder="1101" /></label></>}</>}
            <PnrField label="Personnummer" value={pnr1} onChange={value => { setPnr1(value); setError(null); }} />
            <label className="flex min-h-11 items-center gap-3 text-sm font-semibold"><input type="checkbox" className="size-5" checked={two} onChange={e => setTwo(e.target.checked)} /> Dela avdraget med en person till</label>
            {two && <><PnrField label="Den andra personens personnummer" value={pnr2} onChange={value => { setPnr2(value); setError(null); }} />
              <label className="ek-field">Din andel, procent<input inputMode="numeric" value={share} onChange={e => setShare(e.target.value)} /></label></>}
            {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
            <button type="submit" className="ha-primary w-full" disabled={save.isPending}>{save.isPending ? "Sparar…" : "Spara ROT-uppgifter"}</button>
            {!saved && <button type="button" className="ek-link" onClick={() => setOpen(false)}>Jag ska inte använda ROT</button>}
            <p className="flex gap-2 text-xs leading-relaxed text-muted-foreground"><Lock size={14} className="mt-0.5 shrink-0" /> Uppgifterna skickas krypterat och visas bara för din hantverkare. ROT förutsätter att Skatteverkets villkor är uppfyllda.</p>
          </form>}
  </section>;
}

/** Sifferfält där bindestrecket läggs till av sig självt; varnar direkt när datum eller kontrollsiffra inte stämmer. */
function PnrField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const wrong = pnrLooksWrong(value);
  const hint = useId();
  return <div>
    <label className="ek-field">{label}
      <input inputMode="numeric" autoComplete="off" maxLength={13} aria-invalid={wrong} aria-describedby={wrong ? hint : undefined} value={value} placeholder="ÅÅÅÅMMDD-NNNN"
        onChange={e => onChange(formatPnrInput(e.target.value))} onBlur={() => { const ok = normalizePnr(value); if (ok) onChange(ok); }} />
    </label>
    {wrong && <p id={hint} role="alert" className="mt-1 text-xs font-semibold text-destructive">Personnumret stämmer inte. Kontrollera siffrorna.</p>}
  </div>;
}
