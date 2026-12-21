import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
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

export function useEkAccess(): EkAccess | null {
  const { data } = useEkAccount();
  return data ? ekAccess(data, Date.now()) : null;
}

/** One line while the free month runs, a clear notice when it is over. No price here, so it can show in the app too. */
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
  if (access.state === "trial") {
    return <Link to="/jobb/abonnemang" className="mb-3 inline-flex min-h-11 items-center text-sm text-muted-foreground underline-offset-4 hover:underline">Provperiod: {access.daysLeft} {access.daysLeft === 1 ? "dag" : "dagar"} kvar</Link>;
  }
  return <Link to="/jobb/abonnemang" role="status" className="ek-card mb-4 block">
    <strong className="block">Provperioden är slut</strong>
    <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">Dina jobb finns kvar att läsa och kunden kan fortfarande ge klartecken. Nya jobb, tillägg och utskick kräver abonnemang.</span>
  </Link>;
}
