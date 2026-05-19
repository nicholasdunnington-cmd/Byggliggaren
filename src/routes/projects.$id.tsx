import { createFileRoute, Outlet, useParams, redirect, useSearch } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ProjectTabs } from "@/components/ProjectTabs";
import { fetchProject } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StripeEmbeddedCheckoutForm } from "@/components/StripeEmbeddedCheckout";
import { PaymentTestModeBanner } from "@/components/PaymentTestModeBanner";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";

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
  const qc = useQueryClient();
  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    if (search.checkout === "success") {
      toast.success("Betalning mottagen – projektet aktiveras inom några sekunder.");
      const t = setTimeout(() => qc.invalidateQueries({ queryKey: ["project", id] }), 1500);
      return () => clearTimeout(t);
    }
  }, [search.checkout, id, qc]);

  return (
    <AppShell>
      <PaymentTestModeBanner />
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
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
      </div>

      {project && !project.active && (
        <div className="mb-6 border border-border bg-surface rounded-md p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="font-medium">Aktivera projektet – 199 kr/mån</div>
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
            <DialogTitle>Aktivera projekt – 199 kr/mån</DialogTitle>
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
