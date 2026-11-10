import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Switch } from "@/components/ui/switch";
import { fetchProject } from "@/lib/queries";
import { ProjectSubscriptionPanel } from "@/components/ProjectSubscriptionPanel";

export const Route = createFileRoute("/projects/$id/abonnemang")({
  head: () => ({ meta: [
    { title: "Abonnemang – Byggliggaren" },
    { name: "description", content: "Hantera prenumeration, förnyelse och avaktivering för projektet." },
    { property: "og:title", content: "Abonnemang – Byggliggaren" },
    { property: "og:description", content: "Hantera prenumeration, förnyelse och avaktivering för projektet." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: Subscription,
});

function Subscription() {
  const { id } = useParams({ from: "/projects/$id/abonnemang" });
  const { data: project, isLoading } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  if (isLoading || !project) return <p className="text-sm text-muted-foreground">Laddar…</p>;
  const p = project as any;
  return (
    <div className="max-w-md space-y-2">
      <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Abonnemang</h2>
      <p className="text-sm">Status: <span className="font-medium">{p.active ? "Aktivt" : "Inaktivt"}</span></p>
      {!p.active && <p className="text-sm text-muted-foreground">Projektet aktiveras från översikten.</p>}
      <ProjectSubscriptionPanel projectId={id} project={p} />
      {(!p.site_brand || p.site_brand === "byggliggaren") && <ReceiptEmailToggle id={id} initial={p.monthly_receipt_email !== false} />}
    </div>
  );
}

function ReceiptEmailToggle({ id, initial }: { id: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const qc = useQueryClient();
  const change = async (v: boolean) => {
    setOn(v);
    const { error } = await (supabase.from("projects") as any).update({ monthly_receipt_email: v }).eq("id", id);
    if (error) { setOn(!v); toast.error("Kunde inte spara inställningen"); return; }
    qc.invalidateQueries({ queryKey: ["project", id] });
    toast.success(v ? "Kvittomejl är på" : "Kvittomejl är avstängt");
  };
  return (
    <div className="mt-4 flex items-start justify-between gap-4 rounded-lg border border-border p-3">
      <div>
        <p className="text-sm font-medium">Kvitto via mejl varje månad</p>
        <p className="text-xs text-muted-foreground">Skickas som PDF-länk när abonnemanget dras. Kvittona finns alltid under Kvitton.</p>
      </div>
      <Switch checked={on} onCheckedChange={change} aria-label="Kvitto via mejl varje månad" />
    </div>
  );
}
