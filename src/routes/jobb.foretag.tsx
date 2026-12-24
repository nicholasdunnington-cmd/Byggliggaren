import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EkShell } from "@/components/entreprenadkoll/EkShell";
import { useEkAccount } from "@/components/entreprenadkoll/EkAccount";
import { FirmFields } from "@/components/entreprenadkoll/EkJobForm";
import { EkQuoteLogo } from "@/components/entreprenadkoll/EkQuotePreview";
import { ekHead, requireEntreprenadkollPage } from "@/lib/entreprenadkoll-pages";
import { validCustomerEmail } from "@/lib/ek-delivery";
import { companyOrgNr } from "@/lib/ek-jobs";
import { syncEkReceiptDetails } from "@/lib/ek-billing.functions";

export const Route = createFileRoute("/jobb/foretag")({
  ssr: false,
  head: () => ekHead("Företagsuppgifter", "Firmans namn, organisationsnummer och kontaktuppgifter i Entreprenadkoll."),
  beforeLoad: async () => {
    requireEntreprenadkollPage();
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/logga-in" });
  },
  component: FirmPage,
});

type Firm = { firm_name: string; firm_org_nr: string; firm_logo_data: string; firm_contact: string; firm_phone: string; firm_email: string; firm_address: string };

function FirmPage() {
  const { data: account, isLoading, isError, refetch } = useEkAccount();
  return <EkShell back hideAccountNotice>
    <h1 className="text-2xl font-semibold tracking-tight">Företagsuppgifter</h1>
    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Visas på dina offerter och används på våra kvitton till dig. Ändringar gäller nya jobb.</p>
    {isLoading && <p className="mt-6 text-sm text-muted-foreground">Hämtar dina uppgifter…</p>}
    {isError && <div className="ek-card mt-6"><p className="text-sm">Uppgifterna kunde inte hämtas.</p><button className="ek-link" onClick={() => { void refetch(); }}>Försök igen</button></div>}
    {account && <FirmForm userId={account.user_id} initial={{ firm_name: account.firm_name ?? "", firm_org_nr: account.firm_org_nr ?? "", firm_logo_data: account.firm_logo_data ?? "", firm_contact: account.firm_contact ?? "", firm_phone: account.firm_phone ?? "", firm_email: account.firm_email ?? "", firm_address: account.firm_address ?? "" }} />}
  </EkShell>;
}

function FirmForm({ userId, initial }: { userId: string; initial: Firm }) {
  const qc = useQueryClient();
  const syncReceipt = useServerFn(syncEkReceiptDetails);
  const [firm, setFirm] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<Firm>) => { setFirm(prev => ({ ...prev, ...patch })); setError(null); };
  const save = useMutation({
    mutationFn: async (values: Firm) => {
      const { error: failure } = await supabase.from("ek_accounts").update(values).eq("user_id", userId);
      if (failure) throw failure;
      // Kvittouppgifterna följer med i bakgrunden; sparandet är klart även om betaltjänsten inte svarar.
      await syncReceipt().catch(() => undefined);
    },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ["ek-account"] }); toast.success("Företagsuppgifterna är sparade."); },
    onError: () => toast.error("Uppgifterna kunde inte sparas. Försök igen."),
  });
  function submit() {
    const orgNr = companyOrgNr(firm.firm_org_nr);
    if (firm.firm_org_nr.trim() && !orgNr) { setError("Organisationsnumret är inte ett bolagsnummer. Har du enskild firma lämnar du fältet tomt."); return; }
    if (!validCustomerEmail(firm.firm_email)) { setError("Kontrollera e-postadressen, eller lämna den tom."); return; }
    save.mutate({ firm_name: firm.firm_name.trim(), firm_org_nr: orgNr, firm_logo_data: firm.firm_logo_data, firm_contact: firm.firm_contact.trim(), firm_phone: firm.firm_phone.trim(), firm_email: firm.firm_email.trim(), firm_address: firm.firm_address.trim() });
  }
  return <form className="mt-5 grid gap-4" onSubmit={event => { event.preventDefault(); submit(); }}>
    <FirmFields alwaysOpen name={firm.firm_name} orgNr={firm.firm_org_nr} onChange={patch => set({ ...(patch.name != null ? { firm_name: patch.name } : {}), ...(patch.orgNr != null ? { firm_org_nr: patch.orgNr } : {}) })} />
    <section className="ek-card ek-form-block" aria-label="Kontaktuppgifter">
      <label className="ek-field">Kontaktperson
        <input maxLength={120} autoComplete="name" value={firm.firm_contact} onChange={e => set({ firm_contact: e.target.value })} placeholder="Erik Berg" />
      </label>
      <label className="ek-field">Telefon
        <input type="tel" inputMode="tel" maxLength={30} autoComplete="tel" value={firm.firm_phone} onChange={e => set({ firm_phone: e.target.value })} placeholder="070-123 45 67" />
      </label>
      <label className="ek-field">E-post
        <input type="email" inputMode="email" maxLength={254} autoComplete="email" value={firm.firm_email} onChange={e => set({ firm_email: e.target.value })} placeholder="erik@bergsbygg.se" />
      </label>
      <label className="ek-field">Firmans adress
        <input maxLength={200} autoComplete="street-address" value={firm.firm_address} onChange={e => set({ firm_address: e.target.value })} placeholder="Verkstadsgatan 4, 131 40 Nacka" />
      </label>
    </section>
    <EkQuoteLogo value={firm.firm_logo_data} onChange={value => set({ firm_logo_data: value })} />
    {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
    <button type="submit" className="ha-primary w-full" disabled={save.isPending}>{save.isPending ? "Sparar…" : "Spara"}</button>
  </form>;
}
