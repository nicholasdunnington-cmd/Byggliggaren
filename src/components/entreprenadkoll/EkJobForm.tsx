import { randomUuid } from "@/lib/random-uuid";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Calculator, ChevronLeft, Check, Copy, Mail, MessageSquare } from "lucide-react";
import { searchCompaniesByName } from "@/lib/company-registry.functions";
import type { CompanySuggestion } from "@/lib/company-registry";
import { EK_DEFAULT_MARKUP, EK_MARKUP_CHOICES, EK_MAX_MARKUP, afterRot, companyOrgNr, ekStepComplete, estimatePrice, exVat, formatKr, housingLines, rotLabel, housingValues, priceLine, timeLine, timeframeValid, type EkHousing, type EkPriceModel } from "@/lib/ek-jobs";
import { EkVoiceButton } from "@/components/entreprenadkoll/EkVoiceButton";
import { EkAddressField } from "@/components/entreprenadkoll/EkAddressField";
import { EkBrfField } from "@/components/entreprenadkoll/EkBrfField";
import { EkQuoteLogo, EkQuotePreview } from "@/components/entreprenadkoll/EkQuotePreview";

import { deliveryChannel, deliveryLabel, deliveryNote, validCustomerEmail, type EkDelivery } from "@/lib/ek-delivery";
import { EkDeliveryChoice } from "@/components/entreprenadkoll/EkDeliveryChoice";
import { EkTermsRow } from "@/components/entreprenadkoll/EkTermsRow";
import { EK_DEFAULT_PAYMENT_DAYS, EK_TERMS_REV, type EkFirmContact, type EkJobTerms } from "@/lib/ek-quote-pdf";
import { EkFirmContactLink } from "@/components/entreprenadkoll/EkFirmContact";
import { hourlyEstimate } from "@/lib/ek-hourly-estimate";

export type EkPriceValues = { description: string; price_model: EkPriceModel; fixed_price: number | null; hourly_rate: number | null; material_price: number | null; other_price: number | null; other_label: string | null; material_markup_pct: number | null };
export type EkJobValues = EkPriceValues & EkHousing & EkJobTerms & EkFirmContact & { terms_rev: number; firm_name: string; firm_org_nr: string; firm_logo_data: string; terms_version: string; customer_name: string; customer_phone: string; customer_email: string; address: string; start_date: string | null; end_date: string | null; rot_eligible: boolean | null };
/** `price` is the labour part of a fixed price and `material` its material part; `markup` is the percentage on material for running account. */
type PriceState = { description: string; price_model: EkPriceModel; price: string; material: string; other?: string; otherLabel?: string; markup: string; rate: string };

const toNum = (value: string) => { const n = Number(value.replace(/\s/g, "").replace(",", ".")); return value.trim() !== "" && Number.isFinite(n) && n >= 0 ? n : null; };
const toInt = (value: string) => { const n = toNum(value); return n == null ? null : Math.round(n); };

/** What is to be done and what it costs: shared by the agreement and every addition. */
export function EkPriceFields({ values, onChange, descriptionLabel, voiceRef, part = "all", onCalculatorOpenChange, rotEligible = false }: { rotEligible?: boolean | null; values: PriceState; onChange: (patch: Partial<PriceState>) => void; descriptionLabel: string; voiceRef?: string; part?: "all" | "description" | "price"; onCalculatorOpenChange?: (open: boolean) => void }) {
  const descriptionId = useId();
  const [voiceLeft, setVoiceLeft] = useState<number | null>(null);
  const [calcOpen, setCalcOpen] = useState(false);
  const [hours, setHours] = useState("");
  const manualLabour = useRef(values.price.trim() !== "");
  const [customMarkup, setCustomMarkup] = useState(() => !EK_MARKUP_CHOICES.some(choice => String(choice) === values.markup));
  const [otherOpen, setOtherOpen] = useState(!!values.other);
  const other = toInt(values.other ?? "") ?? 0;
  const labour = toInt(values.price);
  const fixed = labour != null ? { labour, total: labour + (toInt(values.material) ?? 0) + other } : null;
  const rate = toInt(values.rate);
  const hourly = hourlyEstimate(labour, toNum(hours), rate);
  // Kalkylen fyller i arbetskostnaden medan man skriver; beloppet går fortfarande att ändra för hand.
  function calc(next: { hours?: string; rate?: string }) {
    if (next.hours != null) setHours(next.hours);
    const result = estimatePrice({ hours: toNum(next.hours ?? hours), rate: toInt(next.rate ?? values.rate), material: null });
    onChange({ ...(next.rate != null ? { rate: next.rate } : {}), ...(!manualLabour.current && result ? { price: String(result.labour) } : {}) });
  }
  return <>
    <div hidden={part === "price"}>
    <div className="ek-field">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={descriptionId}>{descriptionLabel}</label>
        {voiceRef && <EkVoiceButton voiceRef={voiceRef} onText={(text, left) => { setVoiceLeft(left); onChange({ description: (values.description.trim() ? `${values.description.trim()}\n` : "") + text }); }} />}
      </div>
      <textarea id={descriptionId} required rows={3} maxLength={4000} value={values.description} onChange={e => onChange({ description: e.target.value })} placeholder="T.ex. Rivning och nytt tätskikt i badrum, 6 kvm" />
      {voiceLeft != null && <span className="text-xs font-normal text-muted-foreground" role="status">Kontrollera särskilt siffror och mått innan du sparar. {voiceLeft === 0 ? "Inga fler inläsningar för det här jobbet." : `${voiceLeft} ${voiceLeft === 1 ? "inläsning" : "inläsningar"} kvar för det här jobbet.`}</span>}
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
          <label className="ek-field">Arbete, kr inkl. moms<input required inputMode="numeric" value={values.price} onChange={e => { manualLabour.current = e.target.value.trim() !== ""; onChange({ price: e.target.value }); }} placeholder="35 000" /></label>
          <label className="ek-field">Material, kr inkl. moms<input inputMode="numeric" value={values.material} onChange={e => onChange({ material: e.target.value })} placeholder="10 000" /></label>
        </div>
        {!calcOpen && (otherOpen ? <div className="ek-other-cost">
          <div className="ek-price-row"><label className="ek-field">Kostnad för<input maxLength={80} value={values.otherLabel ?? ""} onChange={e => onChange({ otherLabel: e.target.value })} placeholder="T.ex. resa eller bortforsling" /></label>
          <label className="ek-field">Belopp, kr inkl. moms<input inputMode="numeric" value={values.other ?? ""} onChange={e => onChange({ other: e.target.value })} placeholder="0" /></label></div>
          <div className="flex items-center justify-between gap-3"><span className="text-xs text-muted-foreground">Ingår i totalen. Ger inget ROT-avdrag.</span><button type="button" className="ek-link" onClick={() => { onChange({ other: "", otherLabel: "" }); setOtherOpen(false); }}>Ta bort post</button></div>
        </div> : <button type="button" className="ek-link" onClick={() => setOtherOpen(true)}>+ Lägg till post</button>)}
        {calcOpen && <div className="ek-calc" role="group" aria-label="Räkna ut arbetet">
          <div className="ek-calc-grid">
            <label className="ek-field">Timmar<input inputMode="decimal" value={hours} onChange={e => calc({ hours: e.target.value })} placeholder="25" /></label>
            <label className="ek-field">Timpris inkl. moms<input inputMode="numeric" value={values.rate} onChange={e => calc({ rate: e.target.value })} placeholder="680" /></label>
          </div>
          {hourly && <p className="text-xs leading-snug text-muted-foreground" role="status">
            Motsvarar cirka <strong className="text-foreground">{formatKr(hourly.exclusive)}/tim exkl. moms</strong> ({formatKr(hourly.inclusive)} inkl.). Bara för din kalkyl.
            {hourly.usualTotal != null && hourly.usualTotal !== labour && <span className="block">Ditt vanliga timpris ger {formatKr(hourly.usualTotal)} inkl. moms.{hourly.belowUsual ? " Obs: mer än 20 % under ditt vanliga timpris." : ""}</span>}
          </p>}
        </div>}
        <div className="ek-price-summary" role="status" aria-label="Prissummering">
          <dl className="ek-price-spec"><div data-total><dt>Totalt inkl. moms</dt><dd>{fixed ? formatKr(fixed.total) : "—"}</dd></div>
          <div><dt>Exkl. moms</dt><dd>{fixed ? formatKr(exVat(fixed.total)) : "—"}</dd></div>
          {rotEligible === true && <div data-to-pay><dt>Efter ROT, cirka</dt><dd>{fixed ? formatKr(afterRot(fixed)) : "—"}</dd></div>}</dl>
          <p className="text-xs text-muted-foreground mt-1">{rotEligible === true ? "ROT gäller bara arbetet och förutsätter att kunden har avdragsutrymme kvar." : "Kunden ser totalpriset och hur det fördelas."}</p>
        </div>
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
    const labour = toInt(v.price); const material = toInt(v.material) ?? 0; const other = toInt(v.other ?? "") ?? 0;
    if (labour == null || (v.material.trim() !== "" && toInt(v.material) == null) || ((v.other ?? "").trim() !== "" && toInt(v.other ?? "") == null)) return null;
    return { description, price_model: "fast", fixed_price: labour + material + other, other_price: other > 0 ? other : null, other_label: other > 0 ? (v.otherLabel?.trim() || "Övrigt") : null, hourly_rate: null, material_price: material > 0 ? material : null, material_markup_pct: null };
  }
  const rate = toInt(v.rate); const markup = markupPct(v.markup);
  if (rate == null || markup == null) return null;
  return { description, price_model: "lopande", fixed_price: null, hourly_rate: rate, other_price: null, other_label: null, material_price: null, material_markup_pct: markup };
}

/** The craftsman's own firm: one line once it is saved, otherwise a name search that fills in the company number. */
export function FirmFields({ name, orgNr, onChange, alwaysOpen = false }: { name: string; orgNr: string; onChange: (patch: { name?: string; orgNr?: string }) => void; alwaysOpen?: boolean }) {
  const search = useServerFn(searchCompaniesByName);
  const [open, setOpen] = useState(() => alwaysOpen || !name.trim());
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

export function EkJobForm({ initial, defaultRate, savedTerms, voiceRef, submitLabel, busy, onSubmit, onCancel, stepped = false }: { initial?: Partial<EkJobValues>; defaultRate?: number | null; savedTerms?: string; voiceRef?: string; submitLabel: string; busy: boolean; onSubmit: (values: EkJobValues, used: { rate: number | null; send: boolean; channel: EkDelivery }) => void; onCancel: () => void; stepped?: boolean }) {
  const [step, setStep] = useState(1);
  const [calculating, setCalculating] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (stepped) heading.current?.focus({ preventScroll: true }); }, [step, stepped]);
  const [firm, setFirm] = useState({ name: initial?.firm_name ?? "", orgNr: initial?.firm_org_nr ?? "" });
  const [logo, setLogo] = useState(initial?.firm_logo_data ?? "");
  const [pdfOpen, setPdfOpen] = useState(false);
  const [name, setName] = useState(initial?.customer_name ?? "");
  const [phone, setPhone] = useState(initial?.customer_phone ?? "");
  const [email, setEmail] = useState(initial?.customer_email ?? "");
  const [preferred, setPreferred] = useState<EkDelivery>("sms");
  const channel = deliveryChannel({ customer_phone: phone, customer_email: email }, preferred);
  const [address, setAddress] = useState(initial?.address ?? "");
  const [housing, setHousing] = useState<EkHousing>({ housing_type: initial?.housing_type ?? "villa", property_designation: initial?.property_designation ?? "", apartment_no: initial?.apartment_no ?? "", brf_org_nr: initial?.brf_org_nr ?? "", brf_name: initial?.brf_name ?? "" });
  // Jobb från före ROT-valet saknar svar; hantverkaren väljer när jobbet sparas på nytt.
  const [rot, setRot] = useState<boolean | null>(initial?.rot_eligible ?? null);
  const [dates, setDates] = useState({ start: initial?.start_date ?? "", end: initial?.end_date ?? "" });
  const [draftRef] = useState(() => voiceRef ?? randomUuid());
  const startRate = initial?.hourly_rate ?? defaultRate ?? null;
  const [price, setPrice] = useState<PriceState>({ description: initial?.description ?? "", price_model: initial?.price_model ?? "fast", price: initial?.fixed_price != null ? String(initial.fixed_price - (initial.material_price ?? 0) - (initial.other_price ?? 0)) : "", material: initial?.material_price ? String(initial.material_price) : "", other: initial?.other_price ? String(initial.other_price) : "", otherLabel: initial?.other_label ?? "", markup: String(initial?.material_markup_pct ?? (initial?.price_model === "lopande" ? 0 : EK_DEFAULT_MARKUP)), rate: startRate != null ? String(startRate) : "" });
  // Betalningsvillkoret utgår från det hantverkaren valde senast; beloppsgräns och egna villkor är tomma tills de fylls i.
  const [terms, setTerms] = useState<EkJobTerms>({ payment_days: initial?.payment_days ?? EK_DEFAULT_PAYMENT_DAYS, oral_change_limit: initial?.oral_change_limit ?? null, extra_terms: initial?.extra_terms ?? "", withdrawal: initial?.withdrawal ?? "standard", warranty: initial?.warranty ?? "", insurance: initial?.insurance ?? "" });
  const [contact, setContact] = useState<EkFirmContact>({ firm_phone: initial?.firm_phone ?? "", firm_email: initial?.firm_email ?? "", firm_address: initial?.firm_address ?? "", firm_contact: initial?.firm_contact ?? "" });
  const contactLink = <EkFirmContactLink value={contact} onChange={patch => setContact(prev => ({ ...prev, ...patch }))} />;
  const termsRow = <EkTermsRow standardTerms={(initial?.terms_version ?? "hf17") === "hf17"} value={terms} saved={savedTerms ?? ""} onChange={patch => setTerms(prev => ({ ...prev, ...patch }))} />;
  const [error, setError] = useState<string | null>(null);
  /** Everything the agreement needs, or the step that lacks something and what to say about it. */
  function check(): { values: EkJobValues } | { step: number; error: string } {
    const priced = priceValues(price);
    if (!name.trim()) return { step: 1, error: "Fyll i kundens namn innan du går vidare." };
    if (!validCustomerEmail(email)) return { step: 1, error: "Kontrollera kundens e-postadress, eller lämna den tom." };
    if (rot == null) return { step: 1, error: "Välj om jobbet ger rätt till ROT-avdrag, Ja eller Nej." };
    if (!price.description.trim()) return { step: 2, error: "Beskriv vad som ska göras innan du går vidare." };
    if (!timeframeValid(dates.start, dates.end)) return { step: 2, error: "Klart senast kan inte vara före dagen då arbetet påbörjas." };
    if (!priced) return { step: 3, error: price.price_model === "lopande" && toInt(price.rate) != null ? "Välj påslag på material, 0–100 procent, innan du går vidare." : "Fyll i priset med siffror innan du går vidare." };
    const orgNr = companyOrgNr(firm.orgNr);
    if (firm.orgNr.trim() && !orgNr) return { step: 3, error: "Organisationsnumret är inte ett bolagsnummer. Har du enskild firma lämnar du fältet tomt." };
    return { values: { ...priced, ...terms, extra_terms: terms.extra_terms.trim(), warranty: terms.warranty.trim(), insurance: terms.insurance.trim(), firm_phone: contact.firm_phone.trim(), firm_email: validCustomerEmail(contact.firm_email) ? contact.firm_email.trim() : "", firm_address: contact.firm_address.trim(), firm_contact: contact.firm_contact.trim(), terms_rev: initial?.terms_rev ?? EK_TERMS_REV, ...housingValues(rot ? housing : { ...housing, property_designation: "", apartment_no: "", brf_org_nr: "", brf_name: "" }), rot_eligible: rot, firm_name: firm.name.trim(), firm_org_nr: orgNr, firm_logo_data: logo, terms_version: initial?.terms_version ?? "hf17", customer_name: name.trim(), customer_phone: phone.trim(), customer_email: email.trim(), address: address.trim(), start_date: dates.start || null, end_date: dates.end || null } };
  }
  function move(next: number) {
    // Granskningen visar det färdiga avtalet, så den öppnas först när inget saknas.
    const result = stepped && next === 4 ? check() : null;
    const missing = result && "error" in result ? result : null;
    setError(missing?.error ?? null); setStep(missing?.step ?? next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function finish(send: boolean) {
    const result = check();
    if ("error" in result) { if (stepped) setStep(result.step); setError(result.error); return; }
    setError(null);
    onSubmit(result.values, { rate: toInt(price.rate), send, channel });
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (stepped && step < 4) move(step + 1);
    else finish(stepped);
  }
  const reviewed = stepped && step === 4 ? check() : null;
  const preview = reviewed && "values" in reviewed ? reviewed.values : null;
  return <form onSubmit={submit} onChange={() => setError(null)} noValidate={stepped} className={stepped ? "ek-job-wizard" : "space-y-3"}>
    {stepped && <>
      <nav aria-label="Steg i nytt jobb" className="ek-job-steps">
        {["Kund", "Jobb", "Pris", "Granska"].map((label, index) => <button type="button" key={label} disabled={busy} aria-current={index + 1 === step ? "step" : undefined} onClick={() => move(index + 1)}>
          <span>{ekStepComplete(index + 1, { name, description: price.description, priced: priceValues(price) != null }) ? <Check size={14} aria-label="Ifyllt" /> : index + 1}</span>{label}
        </button>)}
      </nav>
      <div className="sr-only">
        <h2 ref={heading} tabIndex={-1}>{step === 1 ? "Vem är kunden?" : step === 2 ? "Vad ska göras?" : step === 3 ? "Vad kostar jobbet?" : "Granska och skicka"}</h2>
      </div>
    </>}
    <div className="ek-job-content">
      {!stepped && <FirmFields name={firm.name} orgNr={firm.orgNr} onChange={patch => setFirm(prev => ({ ...prev, ...patch }))} />}
      {!stepped && <div className="flex flex-wrap items-center gap-x-5 gap-y-1"><EkQuoteLogo value={logo} onChange={setLogo} />{contactLink}</div>}
      <section hidden={stepped && step !== 1} className="ek-card ek-form-block ek-customer-block" aria-label="Kund">
        <div className="ek-customer-contact"><label className="ek-field">Kundens namn<input aria-invalid={!!error && !name.trim()} aria-describedby={error && !name.trim() ? "ek-customer-name-error" : undefined} required maxLength={120} autoComplete="off" value={name} onChange={e => setName(e.target.value)} placeholder="Anna Andersson" /></label>
        {error && !name.trim() && <p id="ek-customer-name-error" role="alert" className="text-xs font-semibold text-destructive">{error}</p>}
        <div className="ek-customer-row">
          <label className="ek-field"><span className="ek-contact-label">Mobilnummer{phone.trim() && <span className="ek-contact-mark">SMS</span>}</span><input type="tel" inputMode="tel" maxLength={30} autoComplete="off" value={phone} onChange={e => setPhone(e.target.value)} placeholder="070-123 45 67" /></label>
          <label className="ek-field"><span className="ek-contact-label">E-postadress{email.trim() && validCustomerEmail(email) && <span className="ek-contact-mark">Mejl</span>}</span><input type="email" inputMode="email" maxLength={254} autoComplete="off" value={email} onChange={e => setEmail(e.target.value)} placeholder="anna@exempel.se" /></label>
        </div>
        <p className="text-xs text-muted-foreground">Mobil eller e-post räcker. Annars kopierar du länken.</p>
        </div><div className="ek-customer-address"><EkAddressField value={address} onChange={setAddress} /></div>
        <div className={stepped ? "ek-rot-fields" : "contents"}>
        <h3 className="text-sm font-semibold">Ger jobbet ROT-avdrag?</h3>
        <div className="ek-seg ek-seg-3" role="group" aria-label="ROT-avdrag">
          <button type="button" aria-pressed={rot === false} onClick={() => { setRot(false); setError(null); }}>Nej</button>
          <button type="button" aria-pressed={rot === true && housing.housing_type === "villa"} onClick={() => { setRot(true); setError(null); setHousing(prev => ({ ...prev, housing_type: "villa" })); }}>Ja, hus</button>
          <button type="button" aria-pressed={rot === true && housing.housing_type === "lagenhet"} onClick={() => { setRot(true); setError(null); setHousing(prev => ({ ...prev, housing_type: "lagenhet" })); }}>Ja, lägenhet</button>
        </div>
        {rot === false && <p className="text-xs text-muted-foreground">Inget ROT-avdrag i offerten. Inga personnummer behövs.</p>}
        {rot && <>
        {housing.housing_type === "villa" ? <label className="ek-field">Fastighetsbeteckning<input maxLength={120} autoComplete="off" value={housing.property_designation} onChange={e => setHousing(prev => ({ ...prev, property_designation: e.target.value }))} placeholder="Nacka Sicklaön 1:24" /><span className="text-xs font-normal text-muted-foreground">{stepped ? "För ROT i hus. Kan kompletteras senare." : "Frivilligt. Fyll i själv tills adressuppslaget är anslutet."}</span></label>
          : <div className={stepped ? "ek-housing-row" : "contents"}><label className="ek-field">Lägenhetsnummer<input maxLength={30} autoComplete="off" value={housing.apartment_no} onChange={e => setHousing(prev => ({ ...prev, apartment_no: e.target.value }))} placeholder="T.ex. 1101" />{!stepped && <span className="text-xs font-normal text-muted-foreground">Frivilligt. Ange föreningens nummer om det skiljer sig från adressens.</span>}</label>
            <EkBrfField orgNr={housing.brf_org_nr} name={housing.brf_name} near={address} wide={stepped} onChange={patch => setHousing(prev => ({ ...prev, ...patch }))} />
            {stepped && <p className="ek-housing-note text-xs text-muted-foreground">Skriv föreningens namn, så fylls org.nr i.</p>}</div>}</>}
        </div>
      </section>
      <section hidden={stepped && (step === 1 || step === 4)} className="ek-card ek-form-block" aria-label="Jobb och pris">
        <EkPriceFields rotEligible={rot} values={price} onChange={patch => setPrice(prev => ({ ...prev, ...patch }))} descriptionLabel="Vad ska göras?" voiceRef={draftRef} part={!stepped ? "all" : step === 2 ? "description" : "price"} onCalculatorOpenChange={setCalculating} />
        <div hidden={stepped && step !== 2} className="ek-time-fields" role="group" aria-label="Tidsram, frivilligt">
          <div className="ek-time-row">
            <label className="ek-field">Påbörjas<input type="date" value={dates.start} onChange={e => setDates(prev => ({ ...prev, start: e.target.value }))} /></label>
            <label className="ek-field">Klart senast<input type="date" min={dates.start || undefined} value={dates.end} onChange={e => setDates(prev => ({ ...prev, end: e.target.value }))} /></label>
          </div>
          <p className="ek-time-note text-xs text-muted-foreground">Tidsramen är frivillig. Lämna tomt om ni inte har bestämt dagar.</p>
        </div>
      </section>
      {preview && <section className="ek-review" aria-label="Granska innan du skickar">
        <div className="ek-quote-tools"><button type="button" className="ha-secondary" aria-label="Visa offert som PDF" onClick={() => setPdfOpen(true)}>Offert (PDF)</button><EkQuoteLogo value={logo} onChange={setLogo} compact /></div>
        <div className="ek-review-row">
          <div className="ek-review-head"><h3>Kund</h3><button type="button" className="ek-link" aria-label="Ändra kund" onClick={() => move(1)}>Ändra</button></div>
          <p className="truncate font-semibold" title={`${preview.customer_name} · ${channel === "email" ? preview.customer_email : preview.customer_phone}`}>{preview.customer_name}{(channel === "email" ? preview.customer_email : preview.customer_phone) && <span className="font-normal text-muted-foreground"> · {channel === "email" ? preview.customer_email : preview.customer_phone}</span>}</p>
          {preview.address && <p className="text-sm">{preview.address}</p>}
          <p className="truncate text-sm text-muted-foreground">{[rotLabel(preview.rot_eligible), ...housingLines(preview)].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="ek-review-row">
          <div className="ek-review-head"><h3>Det här ska göras</h3><button type="button" className="ek-link" aria-label="Ändra jobbet" onClick={() => move(2)}>Ändra</button></div>
          <p className="ek-review-text" tabIndex={0}>{preview.description}</p>
          {timeLine(preview) && <p className="mt-1 text-sm text-muted-foreground">{timeLine(preview)}</p>}
        </div>
        <div className="ek-review-row">
          <div className="ek-review-head"><h3>Pris</h3><button type="button" className="ek-link" aria-label="Ändra pris" onClick={() => move(3)}>Ändra</button></div>
          <p className="text-sm font-semibold leading-relaxed">{preview.price_model === "lopande" ? `Löpande räkning: ${formatKr(preview.hourly_rate ?? 0)}/timme inkl. moms. Material enligt kvitto${preview.material_markup_pct ? ` + ${preview.material_markup_pct} % påslag` : ", utan påslag"}.` : priceLine(preview)}</p>
          <div className="flex items-center justify-between gap-3"><p className="min-w-0 truncate text-xs text-muted-foreground">Från {preview.firm_name || "din firma (inget namn ifyllt)"}{preview.firm_name && preview.firm_org_nr ? ` · ${preview.firm_org_nr}` : ""}</p>{contactLink}</div>
        </div>
        {termsRow}
        <EkDeliveryChoice contact={preview} value={channel} onChange={setPreferred} />
        <p className="ek-review-note text-xs text-muted-foreground">{deliveryNote(channel)}</p>
      </section>}
      {!stepped && <section className="ek-card" aria-label="Villkor">{termsRow}</section>}
      {stepped && step === 3 && !calculating && <>
        <FirmFields name={firm.name} orgNr={firm.orgNr} onChange={patch => setFirm(prev => ({ ...prev, ...patch }))} />
      </>}
    </div>
    {preview && pdfOpen && <EkQuotePreview quote={preview} open={pdfOpen} onOpenChange={setPdfOpen} />}
    {error && !(step === 1 && !name.trim()) && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
    <div className={stepped ? "ek-job-actions" : "flex gap-3 pt-1"}>
      {stepped && step === 4
        ? <button type="button" className="ha-secondary" disabled={busy} onClick={() => finish(false)}>Spara utkast</button>
        : <button type="button" className="ha-secondary" disabled={busy} onClick={() => stepped && step > 1 ? move(step - 1) : onCancel()}>{stepped && step > 1 ? <><ChevronLeft size={16} /> Tillbaka</> : "Avbryt"}</button>}
      <button type="submit" className="ha-primary flex-1" disabled={busy}>{busy ? "Sparar…" : !stepped ? submitLabel : step === 1 ? "Nästa: Jobbet" : step === 2 ? "Nästa: Pris" : step === 3 ? "Granska" : <>{channel === "email" ? <Mail size={18} /> : channel === "sms" ? <MessageSquare size={18} /> : <Copy size={18} />}{deliveryLabel(channel)}</>}</button>
    </div>
  </form>;
}
