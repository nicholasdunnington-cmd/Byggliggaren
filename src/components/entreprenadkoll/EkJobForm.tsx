import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Calculator, ChevronLeft, Check } from "lucide-react";
import { searchCompaniesByName } from "@/lib/company-registry.functions";
import type { CompanySuggestion } from "@/lib/company-registry";
import { EK_DEFAULT_MARKUP, EK_MARKUP_CHOICES, EK_MAX_MARKUP, afterRot, companyOrgNr, ekStepComplete, estimatePrice, exVat, formatKr, housingValues, type EkHousing, type EkPriceModel } from "@/lib/ek-jobs";
import { EkVoiceButton } from "@/components/entreprenadkoll/EkVoiceButton";
import { EkAddressField } from "@/components/entreprenadkoll/EkAddressField";

export type EkPriceValues = { description: string; price_model: EkPriceModel; fixed_price: number | null; hourly_rate: number | null; material_price: number | null; material_markup_pct: number | null };
export type EkJobValues = EkPriceValues & EkHousing & { firm_name: string; firm_org_nr: string; customer_name: string; customer_phone: string; address: string };
/** `price` is the labour part of a fixed price and `material` its material part; `markup` is the percentage on material for running account. */
type PriceState = { description: string; price_model: EkPriceModel; price: string; material: string; markup: string; rate: string };

const toNum = (value: string) => { const n = Number(value.replace(/\s/g, "").replace(",", ".")); return value.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : null; };
const toInt = (value: string) => { const n = toNum(value); return n == null ? null : Math.round(n); };

/** What is to be done and what it costs: shared by the agreement and every addition. */
export function EkPriceFields({ values, onChange, descriptionLabel, voiceRef, part = "all", onCalculatorOpenChange }: { values: PriceState; onChange: (patch: Partial<PriceState>) => void; descriptionLabel: string; voiceRef?: string; part?: "all" | "description" | "price"; onCalculatorOpenChange?: (open: boolean) => void }) {
  const descriptionId = useId();
  const [voiceLeft, setVoiceLeft] = useState<number | null>(null);
  const [calcOpen, setCalcOpen] = useState(false);
  const [hours, setHours] = useState("");
  const [customMarkup, setCustomMarkup] = useState(() => !EK_MARKUP_CHOICES.some(choice => String(choice) === values.markup));
  const labour = toInt(values.price);
  const fixed = labour != null ? { labour, total: labour + (toInt(values.material) ?? 0) } : null;
  const rate = toInt(values.rate);
  // Kalkylen fyller i arbetskostnaden medan man skriver; beloppet går fortfarande att ändra för hand.
  function calc(next: { hours?: string; rate?: string }) {
    if (next.hours != null) setHours(next.hours);
    const result = estimatePrice({ hours: toNum(next.hours ?? hours), rate: toInt(next.rate ?? values.rate), material: null });
    onChange({ ...(next.rate != null ? { rate: next.rate } : {}), ...(result ? { price: String(result.labour) } : {}) });
  }
  return <>
    <div hidden={part === "price"}>
    <div className="ek-field">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={descriptionId}>{descriptionLabel}</label>
        {voiceRef && <EkVoiceButton voiceRef={voiceRef} onText={(text, left) => { setVoiceLeft(left); onChange({ description: (values.description.trim() ? `${values.description.trim()}\n` : "") + text }); }} />}
      </div>
      <textarea id={descriptionId} required rows={3} maxLength={4000} value={values.description} onChange={e => onChange({ description: e.target.value })} placeholder="T.ex. Rivning och nytt tätskikt i badrum, 6 kvm" />
      {voiceLeft != null && <span className="text-xs font-normal text-muted-foreground" role="status">Läs igenom texten innan du sparar. {voiceLeft === 0 ? "Inga fler inläsningar för det här jobbet." : `${voiceLeft} ${voiceLeft === 1 ? "inläsning" : "inläsningar"} kvar för det här jobbet.`}</span>}
    </div>
    </div>
    <div hidden={part === "description"} className="ek-price-section">
    {calcOpen && part === "price" ? <button type="button" className="ek-link" onClick={() => { setCalcOpen(false); onCalculatorOpenChange?.(false); }}><ChevronLeft size={16} /> Till prisval</button> : <div className="ek-seg" role="group" aria-label="Prisform">
      <button type="button" aria-pressed={values.price_model === "fast"} onClick={() => onChange({ price_model: "fast" })}>Fast pris</button>
      <button type="button" aria-pressed={values.price_model === "lopande"} onClick={() => onChange({ price_model: "lopande" })}>Löpande räkning</button>
    </div>}
    {values.price_model === "fast"
      ? <>
        <div className="ek-price-row">
          <label className="ek-field">Arbete, kr inkl. moms<input required inputMode="numeric" value={values.price} onChange={e => onChange({ price: e.target.value })} placeholder="35 000" /></label>
          <label className="ek-field">Material, kr inkl. moms<input inputMode="numeric" value={values.material} onChange={e => onChange({ material: e.target.value })} placeholder="10 000" /></label>
        </div>
        {calcOpen && <div className="ek-calc" role="group" aria-label="Räkna ut arbetet">
          <div className="ek-calc-grid">
            <label className="ek-field">Timmar<input inputMode="decimal" value={hours} onChange={e => calc({ hours: e.target.value })} placeholder="25" /></label>
            <label className="ek-field">Timpris inkl. moms<input inputMode="numeric" value={values.rate} onChange={e => calc({ rate: e.target.value })} placeholder="680" /></label>
          </div>
        </div>}
        <p className="text-sm leading-relaxed text-muted-foreground" role="status">{fixed
          ? <>Fast pris <strong className="text-foreground">{formatKr(fixed.total)}</strong> inkl. moms ({formatKr(exVat(fixed.total))} exkl. moms). Efter ROT cirka {formatKr(afterRot(fixed))}, om kunden har utrymme kvar.</>
          : calcOpen ? "Fyll i timmar och timpris, så räknas arbetet ut." : "Kunden ser summan och hur den fördelas. ROT gäller bara arbetet."}</p>
        {!calcOpen && <button type="button" className="ek-link -my-2" onClick={() => { setCalcOpen(true); onCalculatorOpenChange?.(true); }}><Calculator size={16} /> Räkna ut arbetet från timmar</button>}
      </>
      : <>
        <label className="ek-field">Timpris, kr inkl. moms<input required inputMode="numeric" value={values.rate} onChange={e => onChange({ rate: e.target.value })} placeholder="680" />{rate != null && rate > 0 && <span className="text-xs font-normal text-muted-foreground">Motsvarar {formatKr(exVat(rate))} exkl. moms.</span>}</label>
        <div className="ek-field" role="group" aria-label="Påslag på material">
          <span>Påslag på material</span>
          <div className="ek-markup">
            {EK_MARKUP_CHOICES.map(choice => <button type="button" key={choice} aria-pressed={!customMarkup && values.markup === String(choice)} onClick={() => { setCustomMarkup(false); onChange({ markup: String(choice) }); }}>{choice} %</button>)}
            {customMarkup
              ? <input autoFocus inputMode="numeric" maxLength={3} aria-label="Eget påslag i procent" value={values.markup} onChange={e => onChange({ markup: e.target.value.replace(/\D/g, "") })} placeholder="%" />
              : <button type="button" aria-pressed={false} onClick={() => { setCustomMarkup(true); onChange({ markup: "" }); }}>Eget</button>}
          </div>
          <span className="text-xs font-normal text-muted-foreground">{markupPct(values.markup) === 0 ? "Kunden betalar materialet till inköpspris enligt kvitto." : "Kunden betalar inköpspris enligt kvitto plus påslaget. Det står i avtalet som kunden godkänner."}</span>
        </div>
      </>}
    </div>
  </>;
}

/** A whole percentage within the allowed span, or null while the field is empty or out of range. */
function markupPct(value: string): number | null {
  const pct = toInt(value);
  return pct != null && pct <= EK_MAX_MARKUP ? pct : null;
}

export function priceValues(v: PriceState): EkPriceValues | null {
  const description = v.description.trim();
  if (!description) return null;
  if (v.price_model === "fast") {
    const labour = toInt(v.price); const material = toInt(v.material) ?? 0;
    if (labour == null || (v.material.trim() !== "" && toInt(v.material) == null)) return null;
    return { description, price_model: "fast", fixed_price: labour + material, hourly_rate: null, material_price: material > 0 ? material : null, material_markup_pct: null };
  }
  const rate = toInt(v.rate); const markup = markupPct(v.markup);
  if (rate == null || markup == null) return null;
  return { description, price_model: "lopande", fixed_price: null, hourly_rate: rate, material_price: null, material_markup_pct: markup };
}

/** The craftsman's own firm: one line once it is saved, otherwise a name search that fills in the company number. */
function FirmFields({ name, orgNr, onChange }: { name: string; orgNr: string; onChange: (patch: { name?: string; orgNr?: string }) => void }) {
  const search = useServerFn(searchCompaniesByName);
  const [open, setOpen] = useState(() => !name.trim());
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<CompanySuggestion[]>([]);
  const seq = useRef(0);
  useEffect(() => {
    const text = query.trim();
    if (text.length < 3) { setHits([]); return; }
    const mine = ++seq.current;
    const wait = window.setTimeout(() => {
      search({ data: { name: text } }).then(result => { if (mine === seq.current) setHits(result.companies.slice(0, 5)); }).catch(() => { if (mine === seq.current) setHits([]); });
    }, 700);
    return () => window.clearTimeout(wait);
  }, [query, search]);
  if (!open) {
    return <div className="ek-firm-row">
      <p className="min-w-0 truncate text-sm"><span className="text-muted-foreground">Från </span><strong>{name}</strong>{orgNr && <span className="text-muted-foreground"> · {orgNr}</span>}</p>
      <button type="button" className="ek-link shrink-0" onClick={() => setOpen(true)}>Ändra</button>
    </div>;
  }
  return <section className="ek-card ek-form-block" aria-label="Din firma">
    <label className="ek-field">Din firma (visas för kunden)
      <input maxLength={120} autoComplete="organization" value={name} onChange={e => { onChange({ name: e.target.value }); setQuery(e.target.value); }} placeholder="Bergs Bygg AB" />
    </label>
    {hits.length > 0 && <ul className="ek-suggest" aria-label="Förslag från företagsregistret">{hits.map(hit => <li key={hit.orgNr}>
      <button type="button" onClick={() => { seq.current++; setHits([]); setQuery(""); onChange({ name: hit.name, orgNr: hit.orgNr }); }}>
        <span className="min-w-0 truncate font-semibold">{hit.name}</span><span className="shrink-0 text-muted-foreground">{hit.city ? `${hit.city} · ` : ""}{hit.orgNr}</span>
      </button>
    </li>)}</ul>}
    <label className="ek-field">Organisationsnummer
      <input inputMode="numeric" maxLength={13} autoComplete="off" value={orgNr} onChange={e => onChange({ orgNr: e.target.value })} placeholder="556123-4567" />
      <span className="text-xs font-normal text-muted-foreground">Fylls i när du väljer ditt bolag i listan. Enskild firma? Lämna tomt, personnummer sparas aldrig här.</span>
    </label>
  </section>;
}

export function EkJobForm({ initial, defaultRate, voiceRef, submitLabel, busy, onSubmit, onCancel, stepped = false }: { initial?: Partial<EkJobValues>; defaultRate?: number | null; voiceRef?: string; submitLabel: string; busy: boolean; onSubmit: (values: EkJobValues, used: { rate: number | null }) => void; onCancel: () => void; stepped?: boolean }) {
  const [step, setStep] = useState(1);
  const [calculating, setCalculating] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (stepped) heading.current?.focus({ preventScroll: true }); }, [step, stepped]);
  function move(next: number) {
    setError(null); setStep(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const [firm, setFirm] = useState({ name: initial?.firm_name ?? "", orgNr: initial?.firm_org_nr ?? "" });
  const [name, setName] = useState(initial?.customer_name ?? "");
  const [phone, setPhone] = useState(initial?.customer_phone ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [housing, setHousing] = useState<EkHousing>({ housing_type: initial?.housing_type ?? "villa", property_designation: initial?.property_designation ?? "", apartment_no: initial?.apartment_no ?? "", brf_org_nr: initial?.brf_org_nr ?? "" });
  const [draftRef] = useState(() => voiceRef ?? crypto.randomUUID());
  const startRate = initial?.hourly_rate ?? defaultRate ?? null;
  const [price, setPrice] = useState<PriceState>({ description: initial?.description ?? "", price_model: initial?.price_model ?? "fast", price: initial?.fixed_price != null ? String(initial.fixed_price - (initial.material_price ?? 0)) : "", material: initial?.material_price ? String(initial.material_price) : "", markup: String(initial?.material_markup_pct ?? (initial?.price_model === "lopande" ? 0 : EK_DEFAULT_MARKUP)), rate: startRate != null ? String(startRate) : "" });
  const [error, setError] = useState<string | null>(null);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (stepped && step < 3) {
      move(step + 1); return;
    }
    const priced = priceValues(price);
    if (!name.trim()) { if (stepped) move(1); setError("Fyll i kundens namn innan du sparar jobbet."); return; }
    if (!price.description.trim()) { if (stepped) move(2); setError("Beskriv vad som ska göras innan du sparar jobbet."); return; }
    if (!priced) { setError(price.price_model === "lopande" && toInt(price.rate) != null ? "Välj påslag på material, 0–100 procent, innan du sparar jobbet." : "Fyll i priset med siffror innan du sparar jobbet."); return; }
    const orgNr = companyOrgNr(firm.orgNr);
    if (firm.orgNr.trim() && !orgNr) { setError("Organisationsnumret är inte ett bolagsnummer. Har du enskild firma lämnar du fältet tomt."); return; }
    setError(null);
    onSubmit({ ...priced, ...housingValues(housing), firm_name: firm.name.trim(), firm_org_nr: orgNr, customer_name: name.trim(), customer_phone: phone.trim(), address: address.trim() }, { rate: toInt(price.rate) });
  }
  return <form onSubmit={submit} onChange={() => setError(null)} noValidate={stepped} className={stepped ? "ek-job-wizard" : "space-y-3"}>
    {stepped && <>
      <nav aria-label="Steg i nytt jobb" className="ek-job-steps">
        {["Kund", "Jobb", "Pris"].map((label, index) => <button type="button" key={label} disabled={busy} aria-current={index + 1 === step ? "step" : undefined} onClick={() => move(index + 1)}>
          <span>{ekStepComplete(index + 1, { name, description: price.description, priced: priceValues(price) != null }) ? <Check size={14} aria-label="Ifyllt" /> : index + 1}</span>{label}
        </button>)}
      </nav>
      <div className="sr-only">
        <h2 ref={heading} tabIndex={-1}>{step === 1 ? "Vem är kunden?" : step === 2 ? "Vad ska göras?" : "Vad kostar jobbet?"}</h2>
      </div>
    </>}
    <div className="ek-job-content">
      {!stepped && <FirmFields name={firm.name} orgNr={firm.orgNr} onChange={patch => setFirm(prev => ({ ...prev, ...patch }))} />}
      <section hidden={stepped && step !== 1} className="ek-card ek-form-block" aria-label="Kund">
        <div className={stepped ? "ek-customer-row" : "contents"}>
        <label className="ek-field">Kundens namn<input required maxLength={120} autoComplete="off" value={name} onChange={e => setName(e.target.value)} placeholder="Anna Andersson" /></label>
        <label className="ek-field">Mobilnummer<input type="tel" inputMode="tel" maxLength={30} autoComplete="off" value={phone} onChange={e => setPhone(e.target.value)} placeholder="070-123 45 67" /></label>
        </div>
        <EkAddressField value={address} onChange={setAddress} />
        <div className={stepped ? "ek-rot-fields" : "contents"}>
        {stepped && <h3 className="text-sm font-semibold">Underlag för ROT-avdrag</h3>}
        <div className="ek-seg" role="group" aria-label="Bostadstyp">
          <button type="button" aria-pressed={housing.housing_type === "villa"} onClick={() => setHousing(prev => ({ ...prev, housing_type: "villa" }))}>Hus / fastighet</button>
          <button type="button" aria-pressed={housing.housing_type === "lagenhet"} onClick={() => setHousing(prev => ({ ...prev, housing_type: "lagenhet" }))}>Lägenhet</button>
        </div>
        {housing.housing_type === "villa" ? <label className="ek-field">Fastighetsbeteckning<input maxLength={120} autoComplete="off" value={housing.property_designation} onChange={e => setHousing(prev => ({ ...prev, property_designation: e.target.value }))} placeholder="Nacka Sicklaön 1:24" /><span className="text-xs font-normal text-muted-foreground">{stepped ? "För ROT i hus. Kan kompletteras senare." : "Frivilligt. Fyll i själv tills adressuppslaget är anslutet."}</span></label>
          : <div className={stepped ? "ek-housing-row" : "contents"}><label className="ek-field">Lägenhetsnummer<input maxLength={30} autoComplete="off" value={housing.apartment_no} onChange={e => setHousing(prev => ({ ...prev, apartment_no: e.target.value }))} placeholder="T.ex. 1101" />{!stepped && <span className="text-xs font-normal text-muted-foreground">Frivilligt. Ange föreningens nummer om det skiljer sig från adressens.</span>}</label>
            <label className="ek-field">{stepped ? "Brf-org.nr" : "Föreningens organisationsnummer"}<input aria-label="Föreningens organisationsnummer" maxLength={20} inputMode="numeric" autoComplete="off" value={housing.brf_org_nr} onChange={e => setHousing(prev => ({ ...prev, brf_org_nr: e.target.value }))} placeholder="769600-0000" />{!stepped && <span className="text-xs font-normal text-muted-foreground">Frivilligt, för bostadsrätt. Lämna tomt för annan lägenhet.</span>}</label>
            {stepped && <p className="ek-housing-note text-xs text-muted-foreground">Bostadsrätt: komplettera för ROT vid behov.</p>}</div>}
        </div>
      </section>
      <section hidden={stepped && step === 1} className="ek-card ek-form-block" aria-label="Jobb och pris">
        <EkPriceFields values={price} onChange={patch => setPrice(prev => ({ ...prev, ...patch }))} descriptionLabel="Vad ska göras?" voiceRef={draftRef} part={!stepped ? "all" : step === 2 ? "description" : "price"} onCalculatorOpenChange={setCalculating} />
      </section>
      {stepped && step === 3 && !calculating && <>
        <FirmFields name={firm.name} orgNr={firm.orgNr} onChange={patch => setFirm(prev => ({ ...prev, ...patch }))} />
      </>}
    </div>
    {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
    <div className={stepped ? "ek-job-actions" : "flex gap-3 pt-1"}>
      <button type="button" className="ha-secondary" disabled={busy} onClick={() => stepped && step > 1 ? move(step - 1) : onCancel()}>{stepped && step > 1 ? <><ChevronLeft size={16} /> Tillbaka</> : "Avbryt"}</button>
      <button type="submit" className="ha-primary flex-1" disabled={busy}>{busy ? "Sparar…" : stepped && step < 3 ? (step === 1 ? "Nästa: Jobbet" : "Nästa: Pris") : submitLabel}</button>
    </div>
  </form>;
}
