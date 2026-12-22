import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getEkReferral } from "@/lib/ek-referrals.functions";
import { EK_REFERRAL_MESSAGE, referralLinks } from "@/lib/ek-referrals";
import { toast } from "sonner";
import { ENTREPRENADKOLL_REVIEW_LINKS } from "@/lib/app-store-links";

export function EkRecommend() {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState(EK_REFERRAL_MESSAGE);
  const fetchReferral = useServerFn(getEkReferral);
  const qc = useQueryClient();
  const referral = useMutation({ mutationFn: () => fetchReferral(), onSuccess: () => { void qc.invalidateQueries({ queryKey: ["ek-account"] }); } });
  const { mutate } = referral;
  useEffect(() => { mutate(); }, [mutate]);
  const links = referral.data ? referralLinks(referral.data.token, phone, email, message) : null;
  return <div className="space-y-6">
        <div><h1 className="text-2xl font-semibold tracking-tight">Tipsa en vän</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">När en ny kund börjar betala efter ditt tips bjuder vi dig på en gratis månad. Nästa betalning flyttas fram automatiskt.</p></div>
        <section className="ek-card space-y-4" aria-label="Inbjudan">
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
        </section>
        <section className="ek-card space-y-3" aria-labelledby="ek-review-title">
          <h2 id="ek-review-title" className="text-lg font-semibold">Betygsätt appen</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">Berätta gärna vad du tycker om Entreprenadkoll. Betyg är frivilliga och påverkar inte din gratismånad.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <a className="ha-secondary text-center" href={ENTREPRENADKOLL_REVIEW_LINKS.googlePlay ?? undefined} target="_blank" rel="noopener noreferrer">Betygsätt på Google Play</a>
            {ENTREPRENADKOLL_REVIEW_LINKS.appStore ? <a className="ha-secondary text-center" href={ENTREPRENADKOLL_REVIEW_LINKS.appStore} target="_blank" rel="noopener noreferrer">Betygsätt på App Store</a> : <button className="ha-secondary" type="button" disabled>Betygsätt på App Store</button>}
          </div>
          {!ENTREPRENADKOLL_REVIEW_LINKS.appStore && <p className="text-xs text-muted-foreground">App Store-länken är inte tillgänglig ännu.</p>}
        </section>
  </div>;
}