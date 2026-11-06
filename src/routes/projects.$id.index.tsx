import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { getSiteBrand } from "@/lib/site-brand";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { CheckinQr, projectHasLogoQr } from "@/components/CheckinQr";
import { fetchProject, fetchCheckIns } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Pencil, Printer, CalendarDays, Loader2, PowerOff } from "lucide-react";
import { toast } from "sonner";
import { createBillingPortalSession, cancelProjectSubscription } from "@/utils/payments.functions";
import { getStripeEnvironment } from "@/lib/stripe";
import type { ProjectWithLocation } from "@/lib/location.types";
import { Switch } from "@/components/ui/switch";
import { PresenceBoard } from "@/components/PresenceBoard";
import { restaurantPageHead } from "@/lib/restaurant-settings";
import { futureStartDate, formatSvDate } from "@/lib/deferred-start";
import { ProjectQualityCheck } from "@/components/ProjectQualityCheck";
import { ProjectQuickStart } from "@/components/ProjectQuickStart";

export const Route = createFileRoute("/projects/$id/")({
  head: () => getSiteBrand() === "byggliggaren" ? { meta: [{ title: "Projektöversikt – Byggliggaren" }, { name: "description", content: "Projektinformation, kvalitetskontroll och närvaro på arbetsplatsen." }, { property: "og:title", content: "Projektöversikt – Byggliggaren" }, { property: "og:description", content: "Projektinformation, kvalitetskontroll och närvaro på arbetsplatsen." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] } : restaurantPageHead("Verksamhetsöversikt", "Verksamhetsinformation, QR-kod, närvaro och inställningar för schemaläggning."),
  component: Dashboard,
});

function Dashboard() {
  const { id } = useParams({ from: "/projects/$id/" });
  const qc = useQueryClient();
  const { data: rawProject, isLoading } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const project = rawProject as unknown as ProjectWithLocation | undefined;
  const hostBrand = getSiteBrand();
  const storedBrand = (rawProject as { site_brand?: string } | undefined)?.site_brand;
  const isPizza = hostBrand === "pizza" || storedBrand === "pizza";
  const isLoggen = hostBrand === "personalloggen" || storedBrand === "personalloggen";
  const isConstruction = !isPizza && !isLoggen;
  const { data: checkIns } = useQuery({
    queryKey: ["checkins", id],
    queryFn: () => fetchCheckIns(id),
    enabled: isConstruction,
  });
  const quickStartKey = `byggliggaren:quickstart-dismissed:${id}`;
  const [quickStartDismissed, setQuickStartDismissed] = useState(true);
  useEffect(() => {
    try { setQuickStartDismissed(window.localStorage.getItem(quickStartKey) === "1"); } catch { setQuickStartDismissed(false); }
  }, [quickStartKey]);
  const dismissQuickStart = () => {
    setQuickStartDismissed(true);
    try { window.localStorage.setItem(quickStartKey, "1"); } catch { /* ignore */ }
    window.dispatchEvent(new Event("byggliggaren:quickstart-dismissed"));
  };
  const showQuickStart = isConstruction && checkIns?.length === 0 && !quickStartDismissed;
  const [open, setOpen] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const cancelSub = useServerFn(cancelProjectSubscription);
  const openPortal = useServerFn(createBillingPortalSession);

  async function handleCancel() {
    if (cancelling) return;
    setCancelling(true);
    try {
      const res = await cancelSub({ data: { projectId: id, environment: getStripeEnvironment() } });
      const date = res?.cancelAt ? new Date(res.cancelAt).toLocaleDateString("sv-SE") : null;
      toast.success(
        date
          ? `Projektet avslutas ${date}. Ingen ytterligare debitering görs.`
          : "Projektet avslutas vid periodens slut.",
      );
      setCancelOpen(false);
      await qc.invalidateQueries({ queryKey: ["project", id] });
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte avaktivera projektet");
    } finally {
      setCancelling(false);
    }
  }
  const { data: latestReceiptOren } = useQuery({
    queryKey: ["project-latest-receipt", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("receipts")
        .select("amount")
        .eq("project_id", id)
        .gt("amount", 0)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data?.amount ?? null;
    },
  });

  async function handleExtend() {
    if (portalLoading) return;
    setPortalLoading(true);
    try {
      const url = await openPortal({
        data: {
          projectId: id,
          returnUrl: typeof window !== "undefined" ? window.location.href : "",
          environment: getStripeEnvironment(),
        },
      });
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte öppna prenumerationsportalen");
    } finally {
      setPortalLoading(false);
    }
  }


  if (isLoading || !project) return <p className="text-sm text-muted-foreground">Laddar…</p>;

  const checkinUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/checkin/${project.qr_token}`;

  async function onSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const payload = {
      name: String(f.get("name") || "").trim(),
      address: String(f.get("address") || "").trim(),
      city: String(f.get("city") || "").trim(),
      byggherre: isLoggen ? project?.byggherre ?? "" : String(f.get("byggherre") || "").trim(),
      huvudentreprenor: String(f.get("huvudentreprenor") || "").trim(),
      org_nr: String(f.get("org_nr") || "").trim(),
      skv_id: String(f.get("skv_id") || "").trim(),
      start_date: (f.get("start_date") as string) || null,
      end_date: (f.get("end_date") as string) || null,
    };
    if (!payload.name) return toast.error("Projektnamn krävs");
    const { error } = await supabase.from("projects").update(payload as any).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Sparat");
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["project", id] });
  }

  const activeUntilDate = project.current_period_end
    ? new Date(project.current_period_end).toLocaleDateString("sv-SE")
    : null;

  const netMonthly =
    latestReceiptOren && latestReceiptOren > 0
      ? Math.round(latestReceiptOren / 1.25) / 100
      : 299;
  const monthlyLabel = `${netMonthly.toLocaleString("sv-SE")} kr/mån exkl. moms`;

  const nextPaymentLabel = !project.active
    ? "—"
    : !project.stripe_customer_id
      ? "Ingen automatisk förnyelse"
      : project.cancel_at_period_end
        ? `Ingen – avslutas ${activeUntilDate ?? ""}`.trim()
        : (activeUntilDate ?? "—");

  return (
    <div className={showQuickStart ? "flex flex-col gap-6" : "space-y-6"}>
      {showQuickStart && <ProjectQuickStart projectId={id} active={!!project?.active} startDate={project?.start_date ?? null} onEdit={() => setOpen(true)} onDismiss={dismissQuickStart} onStartDateChanged={() => qc.invalidateQueries({ queryKey: ["project", id] })} />}
      {isLoggen && <section className="border-b border-border pb-5">
        <div className="flex items-center justify-between gap-4">
          <Label htmlFor="restaurant-scheduling" className="text-base">Schemaläggning</Label>
          <Switch id="restaurant-scheduling" checked={rawProject?.scheduling_enabled !== false} onCheckedChange={async (enabled) => {
            const { error } = await supabase.from("projects").update({ scheduling_enabled: enabled }).eq("id", id);
            if (error) return toast.error(error.message);
            await qc.invalidateQueries({ queryKey: ["project", id] });
            toast.success(enabled ? "Schemaläggning aktiverad" : "Enbart stämpelklocka och tidrapportering");
          }} />
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{rawProject?.scheduling_enabled !== false ? "Schema, stämpelklocka och tidrapportering" : "Enbart stämpelklocka och tidrapportering"}</p>
      </section>}
      <div className={isConstruction ? `border-b border-border pb-6 ${showQuickStart ? "order-2" : ""}` : "border border-border rounded-md bg-card p-4 sm:p-6"}>
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">{isPizza ? "Status i verksamheten" : "Status på arbetsplatsen"}</h2>
          <span className="text-xs text-muted-foreground">svensk tid</span>
        </div>
        <PresenceBoard projectId={id} />
      </div>

      <div className={`grid md:grid-cols-2 gap-6 ${showQuickStart ? "order-1" : ""}`}>
        <div className={isConstruction ? "min-w-0 order-2" : "border border-border rounded-md bg-card p-6"}>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">{isPizza ? "Verksamhetsinformation" : "Projektinformation"}</h2>
          <Row label={isPizza ? "Pizzerians namn" : "Projektnamn"} value={project.name} />
          <Row label="Adress" value={project.address} />
          <Row label="Ort" value={project.city} />
          {!isPizza && !isLoggen && <Row label="Byggherre" value={project.byggherre} />}
          <Row label={isPizza || isLoggen ? "Företagsnamn" : "Huvudentreprenör"} value={project.huvudentreprenor} />
          <Row label="Org.nummer" value={project.org_nr} />
          {!isPizza && !isLoggen && <Row label="SKV ID" value={project.skv_id} />}
          <Row label="Startdatum" value={project.start_date} />
          <Row label="Slutdatum" value={project.end_date} />
          <Row label="Status" value={project.active ? "Aktivt" : "Inaktivt"} />
          <Row label="Månadskostnad" value={project.active ? monthlyLabel : `${monthlyLabel} vid aktivering`} />
          <Row label="Nästa betalning" value={nextPaymentLabel} />

          {!isPizza && (
          <div className="mt-3 rounded-md border border-border bg-muted/30 p-3">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 accent-primary"
                checked={(project as any).phonebook_enabled === true}
                onChange={async (e) => {
                  const enabled = e.target.checked;
                  const { error } = await supabase
                    .from("projects")
                    .update({ phonebook_enabled: enabled } as any)
                    .eq("id", id);
                  if (error) return toast.error(error.message);
                  toast.success(enabled ? "Telefonbok aktiverad" : "Telefonbok avaktiverad");
                  qc.invalidateQueries({ queryKey: ["project", id] });
                }}
              />
              <span>
                <span className="block text-sm font-medium">Telefonbok för projektet</span>
                <span className="block text-xs text-muted-foreground">
                  Alla på projektet kan se namn, uppgift och mobilnummer till övriga på samma projekt.
                  Personer godkänner delningen när de registrerar sig.
                </span>
              </span>
            </label>
          </div>
          )}


          {project.active && !project.cancel_at_period_end && (
            <div className="mt-1 flex justify-end">
              <button
                type="button"
                onClick={() => setCancelOpen(true)}
                className="text-xs text-muted-foreground underline underline-offset-2 hover:text-destructive transition-colors"
              >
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
                    Projektet är aktivt fram till slutet av innevarande betalperiod
                    {activeUntilDate ? <> (<span className="font-medium text-foreground">{activeUntilDate}</span>)</> : null}.
                  </span>
                  <span className="block">
                    <span className="font-medium text-foreground">Ingen ytterligare debitering</span> görs. All data och
                    historik finns kvar och du kan återaktivera projektet när som helst.
                  </span>
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className="gap-2 sm:gap-2">
                <Button variant="outline" onClick={() => setCancelOpen(false)} disabled={cancelling}>
                  Avbryt
                </Button>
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
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4 w-full justify-center"
                  onClick={handleExtend}
                  disabled={portalLoading}
                >
                  {portalLoading ? (
                    <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                  ) : (
                    <CalendarDays className="h-4 w-4 mr-1.5" />
                  )}
                  Hantera prenumeration
                </Button>
              ) : (
                <p className="mt-4 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground text-center">
                  Projektet är aktiverat utan löpande prenumeration – ingen betalning dras automatiskt.
                  Du kan aktivera på nytt när perioden löper ut.
                </p>
              )}
              {activeUntilDate && (
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Aktiv till och med {activeUntilDate}
                  {project.stripe_customer_id
                    ? project.cancel_at_period_end
                      ? " – förnyas inte, prenumerationen avslutas då."
                      : " – förnyas därefter automatiskt med 299 kr/mån exkl. moms (373,75 kr inkl. moms)."
                    : ""}
                </p>
              )}

            </>
          )}


          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
                <Pencil className="h-3 w-3" /> {isPizza ? "Redigera verksamhet" : "Redigera projekt"}
              </button>
            </DialogTrigger>
            <DialogContent className="flex h-[min(88dvh,44rem)] max-h-[calc(100dvh-1rem)] max-w-lg flex-col gap-0 overflow-hidden p-0">
              <DialogHeader className="shrink-0 border-b border-border bg-background px-4 pb-3 pt-4 text-left sm:px-6 sm:pt-5">
                <DialogTitle>{isPizza ? "Redigera verksamhet" : "Redigera projekt"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={onSave} className="flex min-h-0 flex-1 flex-col">
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
                  <Field name="name" label={isPizza ? "Pizzerians namn" : "Projektnamn"} defaultValue={project.name} required />
                  <div className="grid grid-cols-2 gap-3">
                    <Field name="address" label="Adress" defaultValue={project.address ?? ""} />
                    <Field name="city" label="Ort" defaultValue={project.city ?? ""} />
                  </div>
                  {!isPizza && !isLoggen && <Field name="byggherre" label="Byggherre" defaultValue={project.byggherre ?? ""} />}
                  <Field name="huvudentreprenor" label={isPizza ? "Företagsnamn (som driver pizzerian)" : isLoggen ? "Företagsnamn" : "Huvudentreprenör"} defaultValue={project.huvudentreprenor ?? ""} />
                  <div className="grid grid-cols-2 gap-3">
                    <Field name="org_nr" label="Org.nummer" defaultValue={project.org_nr ?? ""} />
                    {isPizza || isLoggen ? <input type="hidden" name="skv_id" value={project.skv_id ?? ""} /> : <Field name="skv_id" label="SKV ID" defaultValue={project.skv_id ?? ""} />}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Field name="start_date" label="Startdatum" type="date" defaultValue={project.start_date ?? ""} />
                    <Field name="end_date" label="Slutdatum" type="date" defaultValue={project.end_date ?? ""} />
                  </div>
                </div>
                <DialogFooter className="shrink-0 border-t border-border bg-background px-4 py-3 sm:px-6">
                  <CtaPill type="submit" size="sm" className="w-full justify-center sm:w-auto">Spara ändringar</CtaPill>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className={isConstruction ? "min-w-0 flex flex-col items-center bg-surface p-4 sm:p-6 order-1" : "border border-border rounded-md bg-card p-6 flex flex-col items-center"}>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4 self-start">{isConstruction ? "Incheckning på bygget" : "QR-kod"}</h2>
          <div className="bg-white p-4 border border-border rounded-sm">
            <CheckinQr value={checkinUrl} size={220} withLogo={isPizza || projectHasLogoQr(project.created_at)} brand={isLoggen ? "personalloggen" : isPizza ? "pizza" : "byggliggaren"} />
          </div>
          <a href={checkinUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline mt-3 break-all text-center">{checkinUrl}</a>
          <Link to="/projects/$id/print" params={{ id }} className="mt-4 w-full">
            <Button variant={isConstruction ? "default" : "outline"} className="w-full"><Printer className="h-4 w-4 mr-2" />Skriv ut QR-skylt</Button>
          </Link>
          {!project.active && (() => {
            const start = futureStartDate(project.start_date);
            return (
              <p className="mt-3 w-full rounded-md bg-primary/10 px-3 py-2 text-xs text-foreground">
                {start
                  ? `Vill du ha skylten klar till starten? Aktivera nu och skriv ut direkt – månadsperioden börjar först ${formatSvDate(start)}.`
                  : "QR-koden fungerar för incheckning först när projektet är aktiverat."}
              </p>
            );
          })()}
        </div>
      </div>
      {isConstruction && <div className={showQuickStart ? "order-3" : ""}><ProjectQualityCheck projectId={id} /></div>}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex justify-between py-2 border-b border-border last:border-0 gap-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-right">{value || "—"}</span>
    </div>
  );
}

function Field({ name, label, type = "text", required, defaultValue }: { name: string; label: string; type?: string; required?: boolean; defaultValue?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}{required && " *"}</Label>
      <Input id={name} name={name} type={type} required={required} defaultValue={defaultValue} />
    </div>
  );
}
