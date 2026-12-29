import { Link } from "@tanstack/react-router";
import { useNoticeAllowed } from "@/lib/use-notice-plan";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { needsContactEmail } from "@/lib/account-contact";
import { supabase } from "@/integrations/supabase/client";
import { ekAccess, type EkAccess } from "@/lib/ek-billing";

/** The signed-in person's licence; the account and its free month start the first time it is read. */
export function useEkAccount() {
  return useQuery({
    queryKey: ["ek-account"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("ek_ensure_account");
      if (error || !data) throw error ?? new Error("Kontot kunde inte läsas");
      return data;
    },
    staleTime: 60_000,
  });
}

/** The chosen payment terms and the firm's own terms follow to the next job; a failure here must never stop the job itself. */
export async function rememberEkTerms(userId: string, values: { payment_days: number | null; extra_terms: string; warranty: string; insurance: string }) {
  await supabase.from("ek_accounts").update({ default_payment_days: values.payment_days, saved_warranty: values.warranty.trim(), saved_insurance: values.insurance.trim(), ...(values.extra_terms.trim() ? { saved_extra_terms: values.extra_terms.trim() } : {}) }).eq("user_id", userId);
}

export function useEkAccess(): EkAccess | null {
  const { data } = useEkAccount();
  return data ? ekAccess(data, Date.now()) : null;
}

/** Keep demo identification and access/payment warnings visible; remaining trial days belong on Subscription. */
export function EkAccountNotice() {
  const access = useEkAccess();
  if (access?.state === "demo") {
    return <div role="status" className="ek-card mb-4 text-sm"><strong>Testkonto – permanent aktivt</strong><span className="mt-1 block text-muted-foreground">Alla funktioner är tillgängliga utan betalning eller slutdatum.</span></div>;
  }
  if (!access || access.state === "subscribed") {
    return access?.state === "subscribed" && access.pastDue
      ? <Link to="/jobb/abonnemang" className="ek-card mb-4 block text-sm"><strong>Senaste betalningen gick inte igenom.</strong> Uppdatera kortet under Abonnemang.</Link>
      : null;
  }
  // Remaining trial days live under Account → Subscription, never above the jobs.
  if (access.state === "trial") return null;

  return <Link to="/jobb/abonnemang" role="status" className="ek-card mb-4 block">
    <strong className="block">Provperioden är slut</strong>
    <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">Dina jobb finns kvar att läsa och kunden kan fortfarande ge klartecken. Nya jobb, tillägg och utskick kräver abonnemang.</span>
  </Link>;
}

/** A hidden Apple address tells the customer nothing: point once to Företagsuppgifter, where the firm's own address is saved. */
export function EkContactReminder() {
  const { data: account } = useEkAccount();
  const [loginEmail, setLoginEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  useEffect(() => { void supabase.auth.getSession().then(({ data }) => { setLoginEmail(data.session?.user.email ?? null); setUserId(data.session?.user.id ?? null); }); }, []);
  // Styrs under Popuper & notiser i superadmin (sajt, webb/app och period).
  const allowed = useNoticeAllowed(userId, "contact_reminder", "entreprenadkoll");
  if (!allowed || !account || !needsContactEmail(loginEmail, account.firm_email)) return null;
  return <Link to="/jobb/foretag" className="ek-card mb-4 block text-sm"><strong>Din e-postadress är dold av Apple.</strong> Lägg till firmans e-post under Företagsuppgifter, så syns den på dina offerter.</Link>;
}
