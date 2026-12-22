import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ThumbsUp } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { getEkReferral } from "@/lib/ek-referrals.functions";
import { EK_REFERRAL_MESSAGE, referralLinks } from "@/lib/ek-referrals";
import { toast } from "sonner";

export function EkRecommend() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(EK_REFERRAL_MESSAGE);
  const fetchReferral = useServerFn(getEkReferral);
  const qc = useQueryClient();
  const referral = useMutation({ mutationFn: () => fetchReferral(), onSuccess: () => { void qc.invalidateQueries({ queryKey: ["ek-account"] }); } });
  const links = referral.data ? referralLinks(referral.data.token, phone, email, message) : null;
  return <>
    <button type="button" aria-label="Tipsa en vän" className="ek-recommend-trigger flex size-11 shrink-0 items-center justify-center rounded-full" onClick={() => { setOpen(true); referral.mutate(); }}><ThumbsUp size={25} strokeWidth={1.8} aria-hidden="true" /></button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="ha-theme ek-app max-h-[94dvh] overflow-y-auto">
        <DialogTitle>Tipsa en vän</DialogTitle>
        <DialogDescription>När en ny kund börjar betala efter ditt tips bjuder vi dig på en gratis månad. Nästa betalning flyttas fram automatiskt.</DialogDescription>
        <form className="grid gap-3" onSubmit={e => e.preventDefault()}>
          <label className="ek-field">Vännens mobilnummer<input type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="För SMS" /></label>
          <label className="ek-field">Vännens e-post<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="För mejl" /></label>
          <label className="ek-field">Meddelande<textarea rows={3} maxLength={600} value={message} onChange={e => setMessage(e.target.value)} /></label>
          <p className="text-xs text-muted-foreground">Ett kontaktfält räcker. Du skickar själv från ditt SMS- eller mejlprogram. Vi sparar inte vännens kontaktuppgifter.</p>
          {referral.isPending && <p role="status" className="text-sm">Hämtar din tipslänk…</p>}
          {referral.isError && <div role="alert" className="text-sm"><p>Din tipslänk kunde inte hämtas.</p><button type="button" className="ek-link" onClick={() => referral.mutate()}>Försök igen</button></div>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="ha-primary" disabled={!links || phone.replace(/\D/g, "").length < 6} onClick={() => { if (links) window.location.href = links.sms; }}>Öppna SMS</button>
            <button type="button" className="ha-secondary" disabled={!links || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)} onClick={() => { if (links) window.location.href = links.email; }}>Öppna mejl</button>
          </div>
          <button type="button" className="ek-link justify-self-center" disabled={!links} onClick={async () => { if (!links) return; try { await navigator.clipboard.writeText(links.body); toast.success("Inbjudan kopierad"); } catch { toast.error("Kunde inte kopiera. Använd SMS eller mejl."); } }}>Kopiera inbjudan</button>
        </form>
        {referral.data && <p role="status" className="border-t pt-3 text-sm text-muted-foreground">{referral.data.waiting} väntar på första betalningen · {referral.data.earned} intjänade gratismånader</p>}
        {referral.data && referral.data.earned > referral.data.applied && <p className="text-xs text-muted-foreground">{referral.data.earned - referral.data.applied} månader väntar på att användas. Vid uppsagt abonnemang eller betalningsproblem används de när abonnemanget är aktivt igen.</p>}
        <p className="text-xs text-muted-foreground">En månad per ny betalande kund. Utan abonnemang förlängs din provperiod i stället.</p>
        <p className="text-xs text-muted-foreground">Vännen behöver registrera sig via din tipslänk. Befintliga kunder, egna konton och testbetalningar ger ingen gratismånad.</p>
      </DialogContent>
    </Dialog>
  </>;
}