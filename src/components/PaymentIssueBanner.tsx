import { useEffect, useState } from "react";
import { AlertTriangle, CreditCard, Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { createBillingPortalSession } from "@/utils/payments.functions";
import { getStripeEnvironment } from "@/lib/stripe";

type FailedProject = {
  id: string;
  name: string;
  payment_failed_count: number;
  payment_failed_invoice_url: string | null;
};

/**
 * Visas för projektägare när Stripe har nekat kortet minst två gånger vid
 * förnyelse. Uppmanar användaren att uppdatera kortuppgifterna.
 */
export function PaymentIssueBanner() {
  const [projects, setProjects] = useState<FailedProject[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const openPortal = useServerFn(createBillingPortalSession);

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: rows } = await supabase
        .from("projects")
        .select("id, name, payment_failed_count, payment_failed_invoice_url")
        .eq("owner_id", data.user.id)
        .gte("payment_failed_count", 1);
      if (!cancelled) setProjects((rows as FailedProject[] | null) ?? []);
    });
    return () => { cancelled = true; };
  }, []);

  async function updateCard(projectId: string, fallbackUrl: string | null) {
    setBusyId(projectId);
    setError(null);
    try {
      const url = await openPortal({
        data: {
          projectId,
          returnUrl: `${window.location.origin}/projekt`,
          environment: getStripeEnvironment(),
        },
      });
      window.location.href = url as unknown as string;
    } catch (e) {
      if (fallbackUrl) {
        window.location.href = fallbackUrl;
        return;
      }
      setError(e instanceof Error ? e.message : "Kunde inte öppna betalningsinställningarna.");
    } finally {
      setBusyId(null);
    }
  }

  if (projects.length === 0) return null;

  return (
    <div className="no-print mb-4 space-y-3">
      {projects.map((p) => (
        <div
          key={p.id}
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-destructive">
                Betalningen misslyckades för {p.name}
              </p>
              <p className="mt-1 text-sm text-muted-foreground [text-wrap:pretty]">
                Banken nekade kortet vid förnyelsen av prenumerationen
                {p.payment_failed_count > 1 ? ` (${p.payment_failed_count} försök)` : ""}.
                Uppdatera kortuppgifterna så dras beloppet automatiskt.
              </p>
              <button
                onClick={() => updateCard(p.id, p.payment_failed_invoice_url)}
                disabled={busyId === p.id}
                className="mt-3 inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-60"
              >
                {busyId === p.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                Uppdatera kortuppgifter
              </button>
            </div>
          </div>
        </div>
      ))}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
