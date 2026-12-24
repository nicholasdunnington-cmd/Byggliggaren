import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { EkTermsLink } from "@/components/entreprenadkoll/EkQuotePreview";
import { EK_MAX_EXTRA_TERMS, EK_MAX_WARRANTY, EK_PAYMENT_DAYS, termsSummary, type EkJobTerms } from "@/lib/ek-quote-pdf";

/**
 * Payment terms, an optional limit for small oral additions and the firm's own terms: one line in the form,
 * opened only when the craftsman wants something other than what the line says.
 */
export function EkTermsRow({ value, onChange, saved = "", standardTerms = false }: { value: EkJobTerms; onChange: (patch: Partial<EkJobTerms>) => void; saved?: string; standardTerms?: boolean }) {
  const [open, setOpen] = useState(false);
  const suggestion = saved.trim();
  return <>
    <div className="ek-review-row">
      <div className="ek-review-head"><h3>Villkor</h3><button type="button" className="ek-link" aria-label="Ändra villkor" onClick={() => setOpen(true)}>Ändra</button></div>
      <p className="truncate text-sm" title={termsSummary(value)}>{termsSummary(value)}</p>
    </div>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="ha-theme ek-app max-h-[94dvh] overflow-y-auto">
        <DialogTitle>Villkor i offerten</DialogTitle>
        <DialogDescription>Kunden ser och godkänner villkoren tillsammans med priset.</DialogDescription>
        <div className="ek-field" role="group" aria-label="Betalningsvillkor">
          <span>Fakturan betalas inom</span>
          <div className="ek-markup ek-days">
            {EK_PAYMENT_DAYS.map(days => <button type="button" key={days} aria-pressed={value.payment_days === days} onClick={() => onChange({ payment_days: days })}>{days} dagar</button>)}
          </div>
          <span className="text-xs font-normal text-muted-foreground">Valet följer med till nästa jobb.</span>
        </div>
        <label className="ek-field">Småtillägg utan skriftligt godkännande, kr inkl. moms
          <input inputMode="numeric" maxLength={5} autoComplete="off" value={value.oral_change_limit ?? ""} onChange={e => { const n = Number(e.target.value.replace(/\D/g, "")); onChange({ oral_change_limit: n > 0 ? n : null }); }} placeholder="Tomt: alla tillägg godkänns skriftligt" />
          <span className="text-xs font-normal text-muted-foreground">Frivilligt. Upp till beloppet, sammanlagt för jobbet, räcker det att ni kommer överens muntligt.</span>
        </label>
        <label className="ek-field">Övriga villkor
          <textarea rows={3} maxLength={EK_MAX_EXTRA_TERMS} value={value.extra_terms} onChange={e => onChange({ extra_terms: e.target.value })} placeholder="T.ex. Beställaren står för el, vatten och tillgång till toalett." />
          <span className="text-xs font-normal text-muted-foreground">Frivilligt. Det du skriver sparas som förslag till nästa jobb.</span>
        </label>
        <label className="ek-field">Garanti
          <input maxLength={EK_MAX_WARRANTY} autoComplete="off" value={value.warranty} onChange={e => onChange({ warranty: e.target.value })} placeholder="T.ex. 2 år på utfört arbete" />
          <span className="text-xs font-normal text-muted-foreground">Frivilligt. Står i offerten som ditt eget löfte, utöver kundens rätt att reklamera enligt lag.</span>
        </label>
        <label className="ek-field">Ansvarsförsäkring
          <input maxLength={EK_MAX_WARRANTY} autoComplete="off" value={value.insurance} onChange={e => onChange({ insurance: e.target.value })} placeholder="T.ex. Företagsförsäkring, bolag och nummer" />
          <span className="text-xs font-normal text-muted-foreground">Frivilligt. Garanti och försäkring följer med till nästa jobb.</span>
        </label>
        <label className="flex min-h-11 items-start gap-3 text-sm">
          <input type="checkbox" className="mt-0.5 size-5 shrink-0" checked={value.withdrawal === "bradskande"} onChange={e => onChange({ withdrawal: e.target.checked ? "bradskande" : "standard" })} />
          <span><span className="font-semibold">Brådskande reparation som kunden själv bett om</span><span className="block text-xs text-muted-foreground">Då gäller ingen ångerrätt. Annars får kunden information om 14 dagars ångerrätt och en ångerblankett i offerten.</span></span>
        </label>
        {suggestion && !value.extra_terms.trim() && <div className="rounded-lg bg-muted p-3 text-sm">
          <p className="font-semibold">Dina sparade villkor</p>
          <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-muted-foreground">{suggestion}</p>
          <button type="button" className="ek-link mt-1" onClick={() => onChange({ extra_terms: suggestion })}>Använd de sparade villkoren</button>
        </div>}
        {standardTerms && <p className="text-xs leading-relaxed text-muted-foreground">I övrigt gäller de allmänna bestämmelserna: <EkTermsLink /></p>}
        <button type="button" className="ha-primary" onClick={() => setOpen(false)}>Klart</button>
      </DialogContent>
    </Dialog>
  </>;
}
