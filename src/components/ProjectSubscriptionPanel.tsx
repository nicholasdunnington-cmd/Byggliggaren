import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { CalendarDays, Loader2, PowerOff } from "lucide-react";
import { toast } from "sonner";
import { createBillingPortalSession, cancelProjectSubscription } from "@/utils/payments.functions";
import { getStripeEnvironment } from "@/lib/stripe";
import { getSiteBrand } from "@/lib/site-brand";
import { needsSkvDeregistration } from "@/lib/skv-deregistration";
import { SkvDeregisterNote } from "@/components/SkvDeregisterNote";

type Project = { active?: boolean | null; stripe_customer_id?: string | null; cancel_at_period_end?: boolean | null; current_period_end?: string | null; industry?: string | null; restaurant_trial_end?: string | null; documents_addon_subscription_id?: string | null; documents_addon_active?: boolean | null };

/** Prenumerationshantering och avaktivering – samma logik oavsett var den visas. */
export function ProjectSubscriptionPanel({ projectId, project, isPizza = false }: { projectId: string; project: Project; isPizza?: boolean }) {
  const qc = useQueryClient();
  const [portalLoading, setPortalLoading] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const cancelSub = useServerFn(cancelProjectSubscription);
  const openPortal = useServerFn(createBillingPortalSession);
  const activeUntilDate = project.current_period_end ? new Date(project.current_period_end).toLocaleDateString("sv-SE") : null;

  async function handleCancel() {
    if (cancelling) return;
    setCancelling(true);
    try {
      const res = await cancelSub({ data: { projectId, environment: getStripeEnvironment() } });
      if ("error" in res) throw new Error(res.error);
      const date = res?.cancelAt ? new Date(res.cancelAt).toLocaleDateString("sv-SE") : null;
      toast.success(date ? `Projektet avslutas ${date}. Ingen ytterligare debitering görs.` : "Projektet avslutas vid periodens slut.");
      setCancelOpen(false);
      await qc.invalidateQueries({ queryKey: ["project", projectId] });
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte avaktivera projektet");
    } finally {
      setCancelling(false);
    }
  }

  async function handleExtend() {
    if (portalLoading) return;
    setPortalLoading(true);
    try {
      const url = await openPortal({ data: { projectId, returnUrl: typeof window !== "undefined" ? window.location.href : "", environment: getStripeEnvironment() } });
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte öppna prenumerationsportalen");
    } finally {
      setPortalLoading(false);
    }
  }

  return (
    <>
      {project.active && !project.cancel_at_period_end && (!project.restaurant_trial_end || !!project.stripe_customer_id) && (
        <div className="mt-1 flex justify-end">
          <button type="button" onClick={() => setCancelOpen(true)} className="text-xs text-muted-foreground underline underline-offset-2 hover:text-destructive transition-colors">
            {isPizza ? "Avaktivera verksamhet" : "Avaktivera projekt"}
          </button>
        </div>
      )}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{isPizza ? "Avaktivera verksamhet?" : "Avaktivera projekt?"}</DialogTitle>
            <DialogDescription className="pt-2 space-y-2">
              <span className="block">
                {isPizza ? "Verksamheten" : "Projektet"} är aktiv{isPizza ? "" : "t"} fram till slutet av innevarande betalperiod
                {activeUntilDate ? <> (<span className="font-medium text-foreground">{activeUntilDate}</span>)</> : null}.
              </span>
              <span className="block">
                <span className="font-medium text-foreground">Ingen ytterligare debitering</span> görs. Personalliggarens data och
                historik finns kvar och du kan återaktivera {isPizza ? "verksamheten" : "projektet"} när som helst.
              </span>
              {!isPizza && (project.documents_addon_subscription_id || project.documents_addon_active) && (
                <span className="block">Även tillägget Arbetsmiljö &amp; Entreprenaddagbok sägs upp vid tilläggets periodslut. Dokumenten kan laddas ner i 30 dagar efter avslut.</span>
              )}
              {!isPizza && needsSkvDeregistration({ site_brand: getSiteBrand(), industry: project.industry ?? null }) && <SkvDeregisterNote />}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" onClick={() => setCancelOpen(false)} disabled={cancelling}>Avbryt</Button>
            <Button variant="destructive" onClick={handleCancel} disabled={cancelling}>
              {cancelling ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <PowerOff className="h-4 w-4 mr-1.5" />}
              Avaktivera
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {project.active && (
        <>
          {project.stripe_customer_id ? (
            <Button variant="outline" size="sm" className="mt-4 w-full justify-center" onClick={handleExtend} disabled={portalLoading}>
              {portalLoading ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <CalendarDays className="h-4 w-4 mr-1.5" />}
              Hantera prenumeration
            </Button>
          ) : (
            <p className="mt-4 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground text-center">
              {project.restaurant_trial_end ? "Provmånaden startade när verksamheten skapades. Ingen betalning dras automatiskt." : "Projektet är aktiverat utan löpande prenumeration – ingen betalning dras automatiskt. Du kan aktivera på nytt när perioden löper ut."}
            </p>
          )}
          {activeUntilDate && (
            <p className="text-xs text-muted-foreground text-center mt-2">
              Aktiv till och med {activeUntilDate}
              {project.stripe_customer_id
                ? project.cancel_at_period_end
                  ? " – förnyas inte, prenumerationen avslutas då."
                  : getSiteBrand() === "personalloggen" ? " – förnyas därefter automatiskt med 849 kr/mån exkl. moms (1 061,25 kr inkl. moms)." : " – förnyas därefter automatiskt med 299 kr/mån exkl. moms (373,75 kr inkl. moms)."
                : ""}
            </p>
          )}
        </>
      )}
    </>
  );
}
