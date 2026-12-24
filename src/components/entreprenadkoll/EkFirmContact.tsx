import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { validCustomerEmail } from "@/lib/ek-delivery";
import type { EkFirmContact } from "@/lib/ek-quote-pdf";

/**
 * The firm's own contact details on the quote: one link in the form, opened only when something should change.
 * Everything is optional and follows to the next job once the job is saved.
 */
export function EkFirmContactLink({ value, onChange }: { value: EkFirmContact; onChange: (patch: Partial<EkFirmContact>) => void }) {
  const [open, setOpen] = useState(false);
  const filled = Object.values(value).some(part => part.trim());
  const emailWrong = !validCustomerEmail(value.firm_email);
  return <>
    <button type="button" className="ek-link shrink-0" onClick={() => setOpen(true)}>{filled ? "Kontaktuppgifter" : "Lägg till kontaktuppgifter"}</button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="ha-theme ek-app max-h-[94dvh] overflow-y-auto">
        <DialogTitle>Dina kontaktuppgifter på offerten</DialogTitle>
        <DialogDescription>Frivilligt. Visas under firmans namn och följer med till nästa jobb.</DialogDescription>
        <label className="ek-field">Kontaktperson
          <input maxLength={120} autoComplete="name" value={value.firm_contact} onChange={e => onChange({ firm_contact: e.target.value })} placeholder="Erik Berg" />
        </label>
        <label className="ek-field">Telefon
          <input type="tel" inputMode="tel" maxLength={30} autoComplete="tel" value={value.firm_phone} onChange={e => onChange({ firm_phone: e.target.value })} placeholder="070-123 45 67" />
        </label>
        <label className="ek-field">E-post
          <input type="email" inputMode="email" maxLength={254} autoComplete="email" aria-invalid={emailWrong} value={value.firm_email} onChange={e => onChange({ firm_email: e.target.value })} placeholder="erik@bergsbygg.se" />
          {emailWrong && <span role="alert" className="text-xs font-semibold text-destructive">Kontrollera e-postadressen. Annars tas den inte med i offerten.</span>}
        </label>
        <label className="ek-field">Firmans adress
          <input maxLength={200} autoComplete="street-address" value={value.firm_address} onChange={e => onChange({ firm_address: e.target.value })} placeholder="Verkstadsgatan 4, 131 40 Nacka" />
        </label>
        <button type="button" className="ha-primary" onClick={() => setOpen(false)}>Klart</button>
      </DialogContent>
    </Dialog>
  </>;
}
