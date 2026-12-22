import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight } from "lucide-react";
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
export async function rememberEkTerms(userId: string, values: { payment_days: number | null; extra_terms: string }) {
  await supabase.from("ek_accounts").update({ default_payment_days: values.payment_days, ...(values.extra_terms.trim() ? { saved_extra_terms: values.extra_terms.trim() } : {}) }).eq("user_id", userId);
}

export function useEkAccess(): EkAccess | null {
  const { data } = useEkAccount();
  return data ? ekAccess(data, Date.now()) : null;
}

/** One line while the free month runs, a clear notice when it is over. No price here, so it can show in the app too. */
export function EkAccountNotice({ quiet = false }: { quiet?: boolean }) {
  const access = useEkAccess();
  if (access?.state === "demo") {
    return <div role="status" className="ek-card mb-4 text-sm"><strong>Testkonto – permanent aktivt</strong><span className="mt-1 block text-muted-foreground">Alla funktioner är tillgängliga utan betalning eller slutdatum.</span></div>;
  }
  if (!access || access.state === "subscribed") {
    return access?.state === "subscribed" && access.pastDue
      ? <Link to="/jobb/abonnemang" className="ek-card mb-4 block text-sm"><strong>Senaste betalningen gick inte igenom.</strong> Uppdatera kortet under Abonnemang.</Link>
      : null;
  }
  if (access.state === "trial") {
    // Inne på ett jobb får jobbet stå för sig självt; dagarna som är kvar syns i jobblistan och under Abonnemang.
    if (quiet) return null;
    return <Link to="/jobb/abonnemang" className="ek-pill mb-4"><span className="min-w-0 truncate">{access.daysLeft} {access.daysLeft === 1 ? "dag" : "dagar"} kvar av provperioden</span><ChevronRight size={18} className="shrink-0" /></Link>;
  }
  return <Link to="/jobb/abonnemang" role="status" className="ek-card mb-4 block">
    <strong className="block">Provperioden är slut</strong>
    <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">Dina jobb finns kvar att läsa och kunden kan fortfarande ge klartecken. Nya jobb, tillägg och utskick kräver abonnemang.</span>
  </Link>;
}
