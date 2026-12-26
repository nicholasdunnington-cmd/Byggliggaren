import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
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
import { lookupEkVat } from "@/lib/ek-vat.functions";
import { ekNormalizeVat, ekValidVat } from "@/lib/ek-vat";
import { accountContactKey, fillMissingAccountContact, readAccountContact } from "@/lib/account-contact-store";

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

type Firm = { firm_name: string; firm_org_nr: string; firm_logo_data: string; firm_contact: string; firm_phone: string; firm_email: string; firm_address: string; firm_vat_nr: string };

function FirmPage() {
  const { data: account, isLoading, isError, refetch } = useEkAccount();
  // Kontaktuppgifter som redan finns på kontot föreslås här, så att de inte behöver skrivas två gånger.
  const userId = account?.user_id ?? "";
  const own = useQuery({ queryKey: accountContactKey(userId), queryFn: () => readAccountContact(userId), enabled: !!userId, retry: false });
  return <EkShell back hideAccountNotice>
    <h1 className="text-2xl font-semibold tracking-tight">Företagsuppgifter</h1>
    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Visas på dina offerter och används på våra kvitton till dig. Ändringar gäller nya jobb.</p>
    {isLoading && <p className="mt-6 text-sm text-muted-foreground">Hämtar dina uppgifter…</p>}
    {isError && <div className="ek-card mt-6"><p className="text-sm">Uppgifterna kunde inte hämtas.</p><button className="ek-link" onClick={() => { void refetch(); }}>Försök igen</button></div>}
    {account && !own.isLoading && <FirmForm userId={account.user_id} initial={{ firm_name: account.firm_name ?? "", firm_org_nr: account.firm_org_nr ?? "", firm_logo_data: account.firm_logo_data ?? "", firm_contact: account.firm_contact || own.data?.saved.full_name || "", firm_phone: account.firm_phone || own.data?.saved.contact_phone || "", firm_email: account.firm_email || own.data?.saved.contact_email || "", firm_address: account.firm_address ?? "", firm_vat_nr: account.firm_vat_nr ?? "" }} />}
  </EkShell>;
}

function FirmForm({ userId, initial }: { userId: string; initial: Firm }) {
  const qc = useQueryClient();
  const syncReceipt = useServerFn(syncEkReceiptDetails);
  const lookupVat = useServerFn(lookupEkVat);
  const [firm, setFirm] = useState(initial);
  const vatEdited = useRef(false);
  const [vatNote, setVatNote] = useState("");
  useEffect(() => {
    const orgNr = companyOrgNr(firm.firm_org_nr);
    if (!orgNr || vatEdited.current || (initial.firm_org_nr === firm.firm_org_nr && initial.firm_vat_nr)) return;
    let cancelled = false;
    setVatNote("Kontrollerar momsregistrering…");
    const timer = window.setTimeout(() => {
      lookupVat({ data: { orgNr } }).then(result => {
        if (cancelled || vatEdited.current) return;
        if (result.status === "checked") {
          setFirm(prev => ({ ...prev, firm_vat_nr: result.vat }));
          setVatNote(result.vat ? "Momsnummer ifyllt. Du kan ändra det." : "Inget momsnummer kunde bekräftas. Fältet är frivilligt.");
        } else setVatNote("Momsnumret kunde inte kontrolleras. Du kan skriva det själv.");
      }).catch(() => { if (!cancelled && !vatEdited.current) setVatNote("Momsnumret kunde inte kontrolleras. Du kan skriva det själv."); });
    }, 300);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [firm.firm_org_nr, initial.firm_org_nr, initial.firm_vat_nr, lookupVat]);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<Firm>) => { setFirm(prev => ({ ...prev, ...patch })); setError(null); };
  const save = useMutation({
    mutationFn: async (values: Firm) => {
      const { error: failure } = await supabase.from("ek_accounts").update(values).eq("user_id", userId);
      if (failure) throw failure;
      // Kvittouppgifterna följer med i bakgrunden; sparandet är klart även om betaltjänsten inte svarar.
      await syncReceipt().catch(() => undefined);
      await fillMissingAccountContact(userId, { full_name: values.firm_contact, contact_email: values.firm_email, contact_phone: values.firm_phone }).catch(() => undefined);
    },
    onSuccess: async () => { await Promise.all([qc.invalidateQueries({ queryKey: ["ek-account"] }), qc.invalidateQueries({ queryKey: accountContactKey(userId) })]); toast.success("Företagsuppgifterna är sparade."); },
    onError: () => toast.error("Uppgifterna kunde inte sparas. Försök igen."),
  });
  function submit() {
    const orgNr = companyOrgNr(firm.firm_org_nr);
    if (firm.firm_org_nr.trim() && !orgNr) { setError("Organisationsnumret är inte ett bolagsnummer. Har du enskild firma lämnar du fältet tomt."); return; }
    if (!validCustomerEmail(firm.firm_email)) { setError("Kontrollera e-postadressen, eller lämna den tom."); return; }
    const vat = ekNormalizeVat(firm.firm_vat_nr);
    if (!ekValidVat(vat)) { setError("Kontrollera momsnumret: SE följt av 10 siffror och 01, eller lämna tomt."); return; }
    save.mutate({ firm_name: firm.firm_name.trim(), firm_org_nr: orgNr, firm_logo_data: firm.firm_logo_data, firm_contact: firm.firm_contact.trim(), firm_phone: firm.firm_phone.trim(), firm_email: firm.firm_email.trim(), firm_address: firm.firm_address.trim(), firm_vat_nr: vat });
  }
  return <form className="mt-5 grid gap-4" onSubmit={event => { event.preventDefault(); submit(); }}>
    <FirmFields alwaysOpen name={firm.firm_name} orgNr={firm.firm_org_nr} onChange={patch => {
      if (patch.orgNr != null && patch.orgNr !== firm.firm_org_nr) { vatEdited.current = false; setVatNote(""); }
      set({ ...(patch.name != null ? { firm_name: patch.name } : {}), ...(patch.orgNr != null ? { firm_org_nr: patch.orgNr, ...(patch.orgNr !== firm.firm_org_nr ? { firm_vat_nr: "" } : {}) } : {}) });
    }} />
    <section className="ek-card ek-form-block" aria-label="Momsuppgifter">
      <label className="ek-field">Momsnummer (valfritt)
        <input maxLength={20} autoComplete="off" value={firm.firm_vat_nr} onChange={e => { vatEdited.current = true; setVatNote(""); set({ firm_vat_nr: e.target.value }); }} placeholder="SE556123456701" />
        <span className="text-xs font-normal text-muted-foreground">Fylls i för momsregistrerade bolag. Enskild firma kan skriva numret själv.</span>
      </label>
      {vatNote && <p role="status" className="text-xs text-muted-foreground">{vatNote}</p>}
    </section>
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
