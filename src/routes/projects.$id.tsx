import { createFileRoute, Outlet, useParams, redirect, useSearch, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ProjectTabs } from "@/components/ProjectTabs";
import { fetchProject, fetchProjects } from "@/lib/queries";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronsUpDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StripeEmbeddedCheckoutForm } from "@/components/StripeEmbeddedCheckout";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import { CheckCircle2, AlertCircle, Settings, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { createBillingPortalSession, reactivateProjectSubscription } from "@/utils/payments.functions";
import { getStripeEnvironment } from "@/lib/stripe";

type Search = { checkout?: string };

export const Route = createFileRoute("/projects/$id")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    checkout: typeof s.checkout === "string" ? s.checkout : undefined,
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login" });
  },
  component: ProjectLayout,
});

function ProjectLayout() {
  const { id } = useParams({ from: "/projects/$id" });
  const search = useSearch({ from: "/projects/$id" });
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const { data: projects } = useQuery({ queryKey: ["projects"], queryFn: fetchProjects });
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [waitingForActivation, setWaitingForActivation] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [reactivating, setReactivating] = useState(false);

  // Poll for activation after Stripe checkout returns
  useEffect(() => {
    if (search.checkout !== "success") return;
    setWaitingForActivation(true);
    let attempts = 0;
    const maxAttempts = 20; // 30s @ 1.5s
    const interval = setInterval(async () => {
      attempts++;
      await qc.invalidateQueries({ queryKey: ["project", id] });
      const fresh = qc.getQueryData<any>(["project", id]);
      if (fresh?.active) {
        clearInterval(interval);
        setWaitingForActivation(false);
        toast.success("Projektet är aktiverat!");
      } else if (attempts >= maxAttempts) {
        clearInterval(interval);
        setWaitingForActivation(false);
        toast.message("Betalningen bearbetas fortfarande – ladda om sidan om en stund.");
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [search.checkout, id, qc]);

  async function openPortal() {
    if (portalLoading) return;
    setPortalLoading(true);
    try {
      const url = await createBillingPortalSession({
        data: { projectId: id, returnUrl: window.location.href, environment: getStripeEnvironment() },
      });
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte öppna portalen");
    } finally {
      setPortalLoading(false);
    }
  }

  async function onReactivate() {
    if (reactivating) return;
    setReactivating(true);
    try {
      await reactivateProjectSubscription({
        data: { projectId: id, environment: getStripeEnvironment() },
      });
      toast.success("Prenumerationen fortsätter löpa.");
      await qc.invalidateQueries({ queryKey: ["project", id] });
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte återaktivera");
    } finally {
      setReactivating(false);
    }
  }

  const cancelDate = project?.current_period_end
    ? new Date(project.current_period_end).toLocaleDateString("sv-SE")
    : null;

  return (
    <AppShell>
      <PaymentTestModeBanner />

      {projects && projects.length > 1 && (
        <div className="mb-4 -mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto">
          <div className="flex items-center gap-2 pb-1">
            <span className="text-xs uppercase tracking-wider text-muted-foreground mr-1 shrink-0">Projekt:</span>
            {projects.map((p) => {
              const isCurrent = p.id === id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => !isCurrent && navigate({ to: "/projects/$id", params: { id: p.id } })}
                  className={
                    "shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors " +
                    (isCurrent
                      ? "bg-primary text-primary-foreground border-primary cursor-default"
                      : "bg-background text-foreground border-border hover:bg-muted")
                  }
                  aria-current={isCurrent ? "page" : undefined}
                >
                  <span className={"h-1.5 w-1.5 rounded-full " + (p.active ? "bg-success" : "bg-muted-foreground/50")} />
                  <span className="truncate max-w-[160px]">{p.name}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => navigate({ to: "/projekt" })}
              className="shrink-0 inline-flex items-center px-3 py-1.5 rounded-full text-sm border border-dashed border-border text-muted-foreground hover:bg-muted"
            >
              + Nytt projekt
            </button>
          </div>
        </div>
      )}

      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-semibold">{project?.name ?? "…"}</h1>
            {project && (
              project.active ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-success/10 text-success">
                  <CheckCircle2 className="h-3 w-3" /> Aktiv
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground">
                  <AlertCircle className="h-3 w-3" /> Inaktiv
                </span>
              )
            )}
          </div>
          {project?.address && <p className="text-sm text-muted-foreground mt-0.5">{project.address}</p>}
        </div>
        {project?.active && (
          <Button variant="outline" size="sm" onClick={openPortal} disabled={portalLoading}>
            {portalLoading ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Settings className="h-4 w-4 mr-1.5" />}
            Hantera prenumeration
          </Button>
        )}
      </div>


      {waitingForActivation && (
        <div className="mb-6 border border-border bg-surface rounded-md p-4 flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          <div>
            <div className="font-medium">Bearbetar betalning…</div>
            <p className="text-sm text-muted-foreground mt-0.5">Projektet aktiveras inom några sekunder.</p>
          </div>
        </div>
      )}

      {project && project.active && project.cancel_at_period_end && cancelDate && (
        <div className="mb-6 border border-warning/30 bg-warning/10 rounded-md p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="font-medium">Prenumerationen är uppsagd</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Projektet är aktivt till och med <span className="font-medium text-foreground">{cancelDate}</span>. Därefter stängs incheckning av.
            </p>
          </div>
          <Button variant="outline" onClick={onReactivate} disabled={reactivating}>
            {reactivating ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <RotateCcw className="h-4 w-4 mr-1.5" />}
            Återaktivera
          </Button>
        </div>
      )}

      {project && !project.active && !waitingForActivation && (
        <div className="mb-6 border border-border bg-surface rounded-md p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="font-medium">Aktivera projektet – 199 kr/mån (exkl moms)</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Incheckning via QR är pausad tills projektet är aktivt. Säg upp när du vill.
            </p>
          </div>
          <Button onClick={() => setCheckoutOpen(true)}>Aktivera projekt</Button>
        </div>
      )}

      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-6">
            <DialogTitle>Aktivera projekt – 199 kr/mån (exkl moms)</DialogTitle>
          </DialogHeader>
          <div className="p-4">
            {checkoutOpen && (
              <StripeEmbeddedCheckoutForm priceId="project_monthly" projectId={id} />
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ProjectTabs id={id} />
      <Outlet />
    </AppShell>
  );
}
