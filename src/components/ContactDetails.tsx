import { Link } from "@tanstack/react-router";
import { useNoticeAllowed } from "@/lib/use-notice-plan";
import type { NoticeSite } from "@/lib/notice-settings";
import { useAppMode } from "@/lib/app-mode";
import { isAppBellBrand } from "@/lib/app-bell-notices";
import { getSiteBrand } from "@/lib/site-brand";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { needsContactEmail, type AccountContact } from "@/lib/account-contact";
import { accountContactKey, readAccountContact, saveAccountContact } from "@/lib/account-contact-store";
import { validCustomerEmail } from "@/lib/ek-delivery";

const HIDDEN_NOTE = "Lägg till en e-postadress så att vi kan kontakta dig.";

/** Mitt konto: name, phone and e-mail in one place. Voluntary; empty fields are suggested from details already given elsewhere. */
export function ContactSection({ userId, loginEmail }: { userId: string; loginEmail: string | null }) {
  const qc = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: accountContactKey(userId), queryFn: () => readAccountContact(userId) });
  const [values, setValues] = useState<AccountContact | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { if (data) setValues(prev => prev ?? data.shown); }, [data]);
  const save = useMutation({
    mutationFn: (next: AccountContact) => saveAccountContact(userId, next),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: accountContactKey(userId) }); toast.success("Kontaktuppgifterna är sparade"); },
    onError: () => toast.error("Uppgifterna kunde inte sparas. Försök igen."),
  });
  const set = (patch: Partial<AccountContact>) => { setValues(prev => (prev ? { ...prev, ...patch } : prev)); setError(null); };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!values) return;
    const next = { full_name: values.full_name.trim(), contact_email: values.contact_email.trim(), contact_phone: values.contact_phone.trim() };
    if (!validCustomerEmail(next.contact_email)) { setError("Kontrollera e-postadressen, eller lämna den tom."); return; }
    save.mutate(next);
  }

  return (
    <section className="mb-8 border-t border-border pt-6" aria-labelledby="account-contact-title">
      <h2 id="account-contact-title" className="text-lg font-semibold">Kontaktuppgifter</h2>
      <p className="mt-2 text-sm text-muted-foreground">Frivilligt. Vi använder dem när vi behöver nå dig. Namn och e-post visas för personalen om personalliggaren är pausad.</p>
      {data && needsContactEmail(loginEmail, data.saved.contact_email) && <p role="status" className="mt-3 rounded-md border border-border bg-muted px-3 py-2.5 text-sm">{HIDDEN_NOTE}</p>}
      {isLoading && <p className="mt-3 text-sm text-muted-foreground">Laddar…</p>}
      {isError && <p role="alert" className="mt-3 text-sm text-destructive">Kontaktuppgifterna kunde inte hämtas. Ladda om sidan och försök igen.</p>}
      {values && (
        <form onSubmit={submit} noValidate className="mt-4 grid gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="account-contact-name">Namn</Label>
            <Input id="account-contact-name" maxLength={120} autoComplete="name" value={values.full_name} onChange={e => set({ full_name: e.target.value })} className="text-base" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="account-contact-phone">Telefon</Label>
            <Input id="account-contact-phone" type="tel" inputMode="tel" maxLength={30} autoComplete="tel" value={values.contact_phone} onChange={e => set({ contact_phone: e.target.value })} className="text-base" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="account-contact-email">E-post</Label>
            <Input id="account-contact-email" type="email" inputMode="email" maxLength={254} autoComplete="email" value={values.contact_email} onChange={e => set({ contact_email: e.target.value })} className="text-base" />
          </div>
          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          <Button type="submit" variant="outline" className="h-11 w-full sm:w-fit" disabled={save.isPending}>{save.isPending ? "Sparar…" : "Spara kontaktuppgifter"}</Button>
        </form>
      )}
    </section>
  );
}

/** One quiet line above the content, only for a hidden Apple address with no real address saved. Closing it keeps it closed on this device. */
export function ContactReminder({ userId, loginEmail, site }: { userId: string | null; loginEmail: string | null; site?: NoticeSite }) {
  // Styrs under Popuper & notiser i superadmin (sajt, webb/app och period).
  const appMode = useAppMode();
  const inBell = appMode.native && isAppBellBrand(site ?? getSiteBrand());
  const allowed = useNoticeAllowed(appMode.ready && !inBell ? userId : null, "contact_reminder", site);
  const hidden = appMode.ready && !inBell && allowed && !!userId && needsContactEmail(loginEmail);
  const storageKey = `contact-reminder:${userId ?? ""}`;
  const [closed, setClosed] = useState(true);
  useEffect(() => { if (hidden) setClosed(window.localStorage.getItem(storageKey) === "1"); }, [hidden, storageKey]);
  const { data } = useQuery({ queryKey: accountContactKey(userId ?? ""), queryFn: () => readAccountContact(userId ?? ""), enabled: hidden && !closed });
  if (!hidden || closed || !data || !needsContactEmail(loginEmail, data.shown.contact_email)) return null;
  return (
    <div role="status" className="no-print mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 rounded-md border border-border bg-muted px-3 py-2.5 text-sm">
      <p className="min-w-0"><Link to="/konto" className="font-medium text-primary underline underline-offset-2">Lägg till en e-postadress</Link> så att vi kan kontakta dig.</p>
      <button type="button" aria-label="Stäng påminnelsen" className="-m-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground" onClick={() => { window.localStorage.setItem(storageKey, "1"); setClosed(true); }}><X className="h-4 w-4" /></button>
    </div>
  );
}
