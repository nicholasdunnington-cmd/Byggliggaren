import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import { fetchProject } from "@/lib/queries";
import { getSiteBrand } from "@/lib/site-brand";
import { restaurantPageHead } from "@/lib/restaurant-settings";
import { ProjectSubscriptionPanel } from "@/components/ProjectSubscriptionPanel";
import { useAppMode } from "@/lib/app-mode";
import { appWebManagedText } from "@/lib/app-identity";
import { useServerFn } from "@tanstack/react-start";
import { syncReceiptEmailToStripe } from "@/utils/payments.functions";
import { getStripeEnvironment } from "@/lib/stripe";
import { restaurantVenueStatus } from "@/lib/restaurant-features";

export const Route = createFileRoute("/projects/$id/abonnemang")({
  head: () => getSiteBrand() === "personalloggen" ? restaurantPageHead("Abonnemang", "Hantera abonnemang, kvitton och avaktivering för verksamheten.") : ({ meta: [
    { title: "Abonnemang – Byggliggaren" },
    { name: "description", content: "Hantera prenumeration, förnyelse och avaktivering för projektet." },
    { property: "og:title", content: "Abonnemang – Byggliggaren" },
    { property: "og:description", content: "Hantera prenumeration, förnyelse och avaktivering för projektet." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: Subscription,
});

function Subscription() {
  const mode = useAppMode();
  const { id } = useParams({ from: "/projects/$id/abonnemang" });
  const { data: project, isLoading } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  if (!mode.ready || isLoading || !project) return <p className="text-sm text-muted-foreground">Laddar…</p>;
  const p = project as any;
  if (mode.native) {
    const restaurant = getSiteBrand() === "personalloggen";
    const status = restaurantVenueStatus(project);
    const label = status === "trial" ? "Provmånad" : status === "active" ? "Aktiv" : status === "paused" ? "Pausad" : "Inte aktiverad";
    return <section className="max-w-md space-y-3"><h2 className="text-xl font-semibold">{restaurant ? "Verksamhetsstatus" : "Projektstatus"}</h2><p className="text-sm">Status: <span className="font-medium">{restaurant ? label : p.active ? "Aktivt" : "Inaktivt"}</span></p>{restaurant && status === "trial" && project.restaurant_trial_end && <p className="text-sm text-muted-foreground">Provmånaden slutar {new Date(project.restaurant_trial_end).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" })}.</p>}<p className="text-sm text-muted-foreground">{appWebManagedText(getSiteBrand())}</p></section>;
  }
  return (
    <div className="max-w-md space-y-2">
      <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Abonnemang</h2>
      <p className="text-sm">Status: <span className="font-medium">{p.active ? "Aktivt" : "Inaktivt"}</span></p>
      {getSiteBrand() === "personalloggen" && p.restaurant_trial_end && !p.stripe_subscription_id && !p.parent_project_id && (
        <section className="space-y-2 rounded-md border border-border p-3">
          <p className="text-sm">Provmånaden slutar {new Date(p.restaurant_trial_end).toLocaleDateString("sv-SE")}. Ingen betalning dras automatiskt.</p>
          <p className="text-xs text-muted-foreground">Fortsätt för 849 kr/mån exkl. moms. Vid mindre än två dygn kvar av provmånaden debiteras första betalningen direkt; annars när provmånaden slutar.</p>
          <Button asChild size="sm"><Link to="/projects/$id" params={{ id }} search={{ activate: "1" }}>Förläng verksamheten</Link></Button>
        </section>
      )}
      {!p.active && !p.restaurant_trial_end && <p className="text-sm text-muted-foreground">{getSiteBrand() === "byggliggaren" ? "Projektet" : "Verksamheten"} aktiveras från översikten.</p>}
      <ProjectSubscriptionPanel projectId={id} project={p} isPizza={getSiteBrand() !== "byggliggaren"} />
      <ReceiptEmailSettings id={id} initialOn={p.monthly_receipt_email !== false} initialEmail={p.receipt_email ?? ""} />
    </div>
  );
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function ReceiptEmailSettings({ id, initialOn, initialEmail }: { id: string; initialOn: boolean; initialEmail: string }) {
  const [on, setOn] = useState(initialOn);
  const [email, setEmail] = useState(initialEmail);
  const [saving, setSaving] = useState(false);
  const [loginEmail, setLoginEmail] = useState<string | null>(null);
  const qc = useQueryClient();
  const syncStripe = useServerFn(syncReceiptEmailToStripe);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setLoginEmail(data.session?.user.email ?? null));
  }, []);
  const save = async (patch: Record<string, unknown>) => {
    const { error } = await (supabase.from("projects") as any).update(patch).eq("id", id);
    if (error) { toast.error("Kunde inte spara inställningen"); return false; }
    qc.invalidateQueries({ queryKey: ["project", id] });
    return true;
  };
  const toggle = async (v: boolean) => {
    setOn(v);
    if (await save({ monthly_receipt_email: v })) toast.success(v ? "Kvitton skickas via e-post" : "Kvitton skickas inte längre via e-post");
    else setOn(!v);
  };
  const saveEmail = async () => {
    const value = email.trim();
    if (value && (!EMAIL_RE.test(value) || value.length > 254)) { toast.error("Ange en giltig e-postadress"); return; }
    setSaving(true);
    if (await save({ receipt_email: value || null })) {
      toast.success(value ? `Kvitton skickas till ${value}` : "Kvitton skickas till din inloggningsadress");
      // Kvittoadressen är redan sparad; betalningsleverantörens kundprofil följer med i bakgrunden.
      void syncStripe({ data: { projectId: id, environment: getStripeEnvironment() } }).catch(() => undefined);
    }
    setSaving(false);
  };
  return (
    <div className="mt-4 space-y-3 rounded-lg border border-border p-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium">Kvitton och fakturor via e-post</p>
          <p className="text-xs text-muted-foreground">Skickas som PDF-länk när abonnemanget dras. Kvittona finns alltid under Kvitton.</p>
        </div>
        <Switch checked={on} onCheckedChange={toggle} aria-label="Kvitton och fakturor via e-post" />
      </div>
      {on && (
        <div className="space-y-1.5">
          <label htmlFor="receipt-email" className="text-xs font-medium">Skicka till</label>
          <div className="flex gap-2">
            <Input id="receipt-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={loginEmail ?? "ekonomi@foretaget.se"} className="h-9 min-w-0 text-sm" />
            <Button size="sm" onClick={saveEmail} disabled={saving || email.trim() === initialEmail.trim()}>Spara</Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Lämnas fältet tomt skickas de till {loginEmail ? <span className="font-medium text-foreground">{loginEmail}</span> : "e-postadressen du registrerade dig med"}.
          </p>
        </div>
      )}
    </div>
  );
}
