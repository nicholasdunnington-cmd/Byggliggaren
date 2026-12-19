import { useState, type FormEvent } from "react";
import type { EkPriceModel } from "@/lib/ek-jobs";

export type EkPriceValues = { description: string; price_model: EkPriceModel; fixed_price: number | null; hourly_rate: number | null };
export type EkJobValues = EkPriceValues & { firm_name: string; customer_name: string; customer_phone: string; address: string };

const toInt = (value: string) => { const n = Number(value.replace(/\s/g, "").replace(",", ".")); return value.trim() !== "" && Number.isFinite(n) && n >= 0 ? Math.round(n) : null; };

/** What is to be done and what it costs: shared by the agreement and every addition. */
export function EkPriceFields({ values, onChange, descriptionLabel }: { values: { description: string; price_model: EkPriceModel; price: string; rate: string }; onChange: (patch: Partial<{ description: string; price_model: EkPriceModel; price: string; rate: string }>) => void; descriptionLabel: string }) {
  return <>
    <label className="ek-field">{descriptionLabel}
      <textarea required rows={4} maxLength={4000} value={values.description} onChange={e => onChange({ description: e.target.value })} placeholder="T.ex. Rivning och nytt tätskikt i badrum, 6 kvm" />
    </label>
    <div>
      <p className="mb-2 text-sm font-semibold">Pris</p>
      <div className="ha-price-choice" role="group" aria-label="Prisform">
        <button type="button" className={values.price_model === "fast" ? "ha-primary" : "ha-secondary"} aria-pressed={values.price_model === "fast"} onClick={() => onChange({ price_model: "fast" })}>Fast pris</button>
        <button type="button" className={values.price_model === "lopande" ? "ha-primary" : "ha-secondary"} aria-pressed={values.price_model === "lopande"} onClick={() => onChange({ price_model: "lopande" })}>Löpande räkning</button>
      </div>
    </div>
    {values.price_model === "fast"
      ? <label className="ek-field">Fast pris, kr inkl. moms<input required inputMode="numeric" value={values.price} onChange={e => onChange({ price: e.target.value })} placeholder="45 000" /></label>
      : <label className="ek-field">Timpris, kr inkl. moms<input required inputMode="numeric" value={values.rate} onChange={e => onChange({ rate: e.target.value })} placeholder="680" /><span className="text-xs font-normal text-muted-foreground">Material debiteras till självkostnad enligt inköpsunderlag.</span></label>}
  </>;
}

export function priceValues(v: { description: string; price_model: EkPriceModel; price: string; rate: string }): EkPriceValues | null {
  const fixed = toInt(v.price); const rate = toInt(v.rate);
  if (!v.description.trim() || (v.price_model === "fast" ? fixed == null : rate == null)) return null;
  return { description: v.description.trim(), price_model: v.price_model, fixed_price: v.price_model === "fast" ? fixed : null, hourly_rate: v.price_model === "lopande" ? rate : null };
}

export function EkJobForm({ initial, submitLabel, busy, onSubmit, onCancel }: { initial?: Partial<EkJobValues>; submitLabel: string; busy: boolean; onSubmit: (values: EkJobValues) => void; onCancel: () => void }) {
  const [firm, setFirm] = useState(initial?.firm_name ?? "");
  const [name, setName] = useState(initial?.customer_name ?? "");
  const [phone, setPhone] = useState(initial?.customer_phone ?? "");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [price, setPrice] = useState({ description: initial?.description ?? "", price_model: (initial?.price_model ?? "fast") as EkPriceModel, price: initial?.fixed_price != null ? String(initial.fixed_price) : "", rate: initial?.hourly_rate != null ? String(initial.hourly_rate) : "" });
  const [error, setError] = useState<string | null>(null);
  function submit(e: FormEvent) {
    e.preventDefault();
    const priced = priceValues(price);
    if (!name.trim() || !priced) { setError("Fyll i kundens namn, vad som ska göras och priset med siffror."); return; }
    setError(null);
    onSubmit({ ...priced, firm_name: firm.trim(), customer_name: name.trim(), customer_phone: phone.trim(), address: address.trim() });
  }
  return <form onSubmit={submit} className="space-y-4">
    <label className="ek-field">Kundens namn<input required maxLength={120} autoComplete="off" value={name} onChange={e => setName(e.target.value)} placeholder="Anna Andersson" /></label>
    <label className="ek-field">Kundens mobilnummer<input type="tel" inputMode="tel" maxLength={30} autoComplete="off" value={phone} onChange={e => setPhone(e.target.value)} placeholder="070-123 45 67" /></label>
    <label className="ek-field">Adress där jobbet görs<input maxLength={200} autoComplete="off" value={address} onChange={e => setAddress(e.target.value)} placeholder="Storgatan 1, Nacka" /></label>
    <EkPriceFields values={price} onChange={patch => setPrice(prev => ({ ...prev, ...patch }))} descriptionLabel="Vad ska göras?" />
    <label className="ek-field">Din firma (visas för kunden)<input maxLength={120} value={firm} onChange={e => setFirm(e.target.value)} placeholder="Bergs Bygg AB" /></label>
    {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
    <div className="flex gap-3 pt-1">
      <button type="button" className="ha-secondary" onClick={onCancel}>Avbryt</button>
      <button type="submit" className="ha-primary flex-1" disabled={busy}>{busy ? "Sparar…" : submitLabel}</button>
    </div>
  </form>;
}
