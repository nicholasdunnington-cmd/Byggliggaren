import { SKATTEVERKET_LINKS } from "@/lib/skatteverket-links";
import { projectCheckinMethod } from "@/lib/checkin-method";
import { hasWorkshopFreeMonth } from "@/lib/workshop-free-month";
import { OrgNrCompanyFields } from "@/components/OrgNrCompanyFields";
import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { getSiteBrand } from "@/lib/site-brand";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { CheckinQr, projectHasLogoQr } from "@/components/CheckinQr";
import { fetchProject, fetchCheckIns } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormDialogContent } from "@/components/FormDialogContent";
import { Dialog, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { CircleHelp, Pencil, Printer } from "lucide-react";
import { toast } from "sonner";
import type { ProjectWithLocation } from "@/lib/location.types";
import { PresenceBoard } from "@/components/PresenceBoard";
import { ProjectSubscriptionPanel } from "@/components/ProjectSubscriptionPanel";
import { restaurantPageHead } from "@/lib/restaurant-settings";
import { futureStartDate, formatSvDate } from "@/lib/deferred-start";
import { ProjectQuickStart } from "@/components/ProjectQuickStart";
import { useAppMode } from "@/lib/app-mode";
import { RestaurantQuickStart } from "@/components/personalloggen/RestaurantQuickStart";
import { RESTAURANT_FEATURES, restaurantFeatureState } from "@/lib/restaurant-features";

export const Route = createFileRoute("/projects/$id/")({
  head: () => getSiteBrand() === "byggliggaren" ? { meta: [{ title: "Projektöversikt – Byggliggaren" }, { name: "description", content: "Projektinformation och QR-kod för incheckning på arbetsplatsen." }, { property: "og:title", content: "Projektöversikt – Byggliggaren" }, { property: "og:description", content: "Projektinformation och QR-kod för incheckning på arbetsplatsen." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }] } : restaurantPageHead("Verksamhetsöversikt", "Verksamhetsinformation, QR-kod, närvaro och inställningar för schemaläggning."),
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
    enabled: isConstruction || isLoggen,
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
  const nativeApp = useAppMode().native;
  const showQuickStart = isConstruction && checkIns?.length === 0 && !quickStartDismissed;
  // Restaurangboken: samma princip – guiden visas tills första incheckningen eller tills den döljs.
  const [guideReopened, setGuideReopened] = useState(false);
  const showRestaurantGuide = isLoggen && (guideReopened || (checkIns?.length === 0 && !quickStartDismissed));
  const reopenQuickStart = () => setGuideReopened(true);
  const [open, setOpen] = useState(false);
  const [kioskHelp, setKioskHelp] = useState(false);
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
      ...(isConstruction ? { byggherre_org_nr: String(f.get("byggherre_org_nr") || "").trim() } : {}),
      skv_id: String(f.get("skv_id") || "").trim(),
      start_date: (f.get("start_date") as string) || null,
      end_date: (f.get("end_date") as string) || null,
    };
    if (!payload.name) return toast.error(isConstruction ? "Projektnamn krävs" : "Verksamhetens namn krävs");
    const { error } = await supabase.from("projects").update(payload as any).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Sparat");
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["project", id] });
    qc.invalidateQueries({ queryKey: ["project-quality", id] });
  }

  const activeUntilDate = project.current_period_end
    ? new Date(project.current_period_end).toLocaleDateString("sv-SE")
    : null;

  const netMonthly =
    latestReceiptOren && latestReceiptOren > 0
      ? Math.round(latestReceiptOren / 1.25) / 100
      : isLoggen ? 849 : 299;
  const isExtraSite = !!project.parent_project_id;
  const monthlyLabel = isExtraSite ? "Ingår i huvudverksamhetens abonnemang" : `${netMonthly.toLocaleString("sv-SE")} kr/mån exkl. moms`;

  const nextPaymentLabel = !project.active
    ? "—"
    : !project.stripe_customer_id
      ? "Ingen automatisk förnyelse"
      : project.cancel_at_period_end
        ? `Ingen – avslutas ${activeUntilDate ?? ""}`.trim()
        : (activeUntilDate ?? "—");

  return (
    <div className={showQuickStart ? "flex flex-col gap-6" : "space-y-6"}>
      {showQuickStart && !(nativeApp && !project?.active) && <ProjectQuickStart projectId={id} active={!!project?.active} startDate={project?.start_date ?? null} freeMonth={hasWorkshopFreeMonth({ site_brand: getSiteBrand(), industry: project?.industry ?? null })} onEdit={() => setOpen(true)} onDismiss={dismissQuickStart} onStartDateChanged={() => qc.invalidateQueries({ queryKey: ["project", id] })} />}
      {showRestaurantGuide && <RestaurantQuickStart projectId={id} project={rawProject as never} onEdit={() => setOpen(true)} onDismiss={() => { setGuideReopened(false); dismissQuickStart(); }} />}
      {isLoggen && !showRestaurantGuide && (() => {
        const state = restaurantFeatureState(rawProject as never);
        const on = RESTAURANT_FEATURES.filter((f) => state[f.key]);
        return (
          <section className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
            <div className="min-w-0">
              <h2 className="text-base font-semibold">Funktioner</h2>
              <p className="mt-1 text-sm text-muted-foreground">{on.length > 0 ? on.map((f) => f.title).join(" · ") : "Enbart personalliggare och tidrapportering"}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="outline" size="sm"><Link to="/projects/$id/funktioner" params={{ id }}>Välj funktioner</Link></Button>
              <Button variant="ghost" size="sm" onClick={reopenQuickStart}>Visa kom igång-guiden</Button>
            </div>
          </section>
        );
      })()}
      {!isConstruction && <div className="border border-border rounded-md bg-card p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Status i verksamheten</h2>
          <span className="text-xs text-muted-foreground">svensk tid</span>
        </div>
        <PresenceBoard projectId={id} />
      </div>}

      <div className={`grid md:grid-cols-2 gap-6 ${showQuickStart ? "order-1" : ""}`}>
        <div className={isConstruction ? "min-w-0 order-2" : "border border-border rounded-md bg-card p-6"}>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">{isPizza || isLoggen ? "Verksamhetsinformation" : "Projektinformation"}</h2>
          <Row label={isPizza ? "Pizzerians namn" : isLoggen ? "Verksamhetens namn" : "Projektnamn"} value={project.name} />
          <Row label="Adress" value={project.address} />
          <Row label="Ort" value={project.city} />
          {!isPizza && !isLoggen && <Row label="Byggherre" value={project.byggherre} />}
          {isConstruction && <Row label="Byggherrens organisationsnummer" value={project.byggherre_org_nr} />}
          <Row label={isPizza || isLoggen ? "Företagsnamn" : "Huvudentreprenör"} value={project.huvudentreprenor} />
          <Row label={isConstruction ? "Huvudentreprenörens organisationsnummer" : "Org.nummer"} value={project.org_nr} />
          {!isPizza && !isLoggen && <Row label="SKV ID" value={project.skv_id} />}
          <Row label="Startdatum" value={project.start_date} />
          <Row label="Slutdatum" value={project.end_date} />
          <Row label="Status" value={project.active ? "Aktivt" : "Inaktivt"} />
          {!nativeApp && <Row label="Månadskostnad" value={project.active || isExtraSite ? monthlyLabel : `${monthlyLabel} vid aktivering`} />}
          {!isExtraSite && !nativeApp && <Row label="Nästa betalning" value={nextPaymentLabel} />}

          {nativeApp ? null : isConstruction ? (
            <Link to="/projects/$id/abonnemang" params={{ id }} className="mt-3 inline-block text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">Abonnemang och avaktivering finns under Inställningar → Abonnemang</Link>
          ) : isExtraSite ? null : <ProjectSubscriptionPanel projectId={id} project={project} isPizza={isPizza || isLoggen} />}

          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
                <Pencil className="h-3 w-3" /> {isPizza || isLoggen ? "Redigera verksamhet" : "Redigera projekt"}
              </button>
            </DialogTrigger>
            <FormDialogContent className="flex h-[min(88dvh,44rem)] max-h-[calc(100dvh-1rem)] max-w-lg flex-col gap-0 overflow-hidden p-0">
              <DialogHeader className="shrink-0 border-b border-border bg-background px-4 pb-3 pt-4 text-left sm:px-6 sm:pt-5">
                <DialogTitle>{isPizza || isLoggen ? "Redigera verksamhet" : "Redigera projekt"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={onSave} className="flex min-h-0 flex-1 flex-col">
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
                  <Field name="name" label={isPizza ? "Pizzerians namn" : isLoggen ? "Verksamhetens namn" : "Projektnamn"} defaultValue={project.name} required />
                  <div className="grid grid-cols-2 gap-3">
                    <Field name="address" label="Adress" defaultValue={project.address ?? ""} />
                    <Field name="city" label="Ort" defaultValue={project.city ?? ""} />
                  </div>
                  {isConstruction ? <>
                    <OrgNrCompanyFields orgFieldName="byggherre_org_nr" nameFieldName="byggherre" orgLabel="Byggherrens organisationsnummer" nameLabel="Byggherre (beställare)" defaultOrgNr={project.byggherre_org_nr} defaultName={project.byggherre ?? ""} hideHelp />
                    <div className="border-t border-border pt-3" />
                    <OrgNrCompanyFields nameFieldName="huvudentreprenor" orgLabel="Huvudentreprenörens organisationsnummer" nameLabel="Huvudentreprenörens företagsnamn" defaultOrgNr={project.org_nr ?? ""} defaultName={project.huvudentreprenor ?? ""} hideHelp />
                    <Field name="skv_id" label="Byggarbetsplatsens ID hos Skatteverket (SKV ID)" defaultValue={project.skv_id ?? ""} labelAction={<a href={SKATTEVERKET_LINKS.construction.href} target="_blank" rel="noopener noreferrer" className="shrink-0 text-xs text-primary underline underline-offset-2">Skatteverket ↗</a>} />
                  </> : <>
                    <Field name="huvudentreprenor" label={isPizza ? "Företagsnamn (som driver pizzerian)" : "Företagsnamn"} defaultValue={project.huvudentreprenor ?? ""} />
                    <Field name="org_nr" label="Org.nummer" defaultValue={project.org_nr ?? ""} />
                    <input type="hidden" name="skv_id" value={project.skv_id ?? ""} />
                  </>}
                  <div className="grid grid-cols-2 gap-3">
                    <Field name="start_date" label="Startdatum" type="date" defaultValue={project.start_date ?? ""} />
                    <Field name="end_date" label="Slutdatum" type="date" defaultValue={project.end_date ?? ""} />
                  </div>
                </div>
                <DialogFooter className="shrink-0 border-t border-border bg-background px-4 py-3 sm:px-6">
                  <CtaPill type="submit" size="sm" className="w-full justify-center sm:w-auto">Spara ändringar</CtaPill>
                </DialogFooter>
              </form>
            </FormDialogContent>
          </Dialog>
        </div>

        <div className={isConstruction ? "min-w-0 flex flex-col items-center bg-surface p-4 sm:p-6 order-1" : "border border-border rounded-md bg-card p-6 flex flex-col items-center"}>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4 self-start">{isConstruction ? "Incheckning på bygget" : "QR-kod"}</h2>
          <div className="bg-white p-4 border border-border rounded-sm">
            <CheckinQr value={checkinUrl} size={220} withLogo={isPizza || projectHasLogoQr(project.created_at)} brand={isLoggen ? "personalloggen" : isPizza ? "pizza" : "byggliggaren"} />
          </div>
          <a href={checkinUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline mt-3 break-all text-center">{checkinUrl}</a>
          {(isConstruction || (isLoggen && projectCheckinMethod(project) !== "mobile")) && <div className="mt-2 flex items-center justify-center gap-1">
            <Button asChild variant="link" size="sm" className="h-auto px-0 py-1 text-xs font-normal text-muted-foreground"><Link to="/checkin/$token" params={{ token: project.qr_token }} search={isLoggen ? { kiosk: "1", k: project.kiosk_key } : { kiosk: "1" }} target="_blank" rel="noopener noreferrer">Öppna som stämpelklocka</Link></Button>
            <Popover open={kioskHelp} onOpenChange={setKioskHelp}>
              <PopoverTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" aria-label="Om stämpelklocka på surfplatta" onMouseEnter={() => setKioskHelp(true)}><CircleHelp className="h-3.5 w-3.5" /></Button></PopoverTrigger>
              <PopoverContent className="text-xs" onMouseLeave={() => setKioskHelp(false)}>{isLoggen ? "För en gemensam iPad eller surfplatta där personalen checkar in och ut. Öppna länken på surfplattan medan du är inloggad, så blir den verksamhetens stämpelklocka." : "För en gemensam iPad eller surfplatta på arbetsplatsen där personalen kan checka in och ut."}</PopoverContent>
            </Popover>
          </div>}
          <Link to="/projects/$id/print" params={{ id }} className="mt-4 w-full">
            <Button variant={isConstruction ? "default" : "outline"} className="w-full"><Printer className="h-4 w-4 mr-2" />Skriv ut QR-skylt</Button>
          </Link>
          {!project.active && (() => {
            const start = futureStartDate(project.start_date);
            return (
              <p className="mt-3 w-full rounded-md bg-primary/10 px-3 py-2 text-xs text-foreground">
                {start && !nativeApp
                  ? `Vill du ha skylten klar till starten? Aktivera nu och skriv ut direkt – månadsperioden börjar först ${formatSvDate(start)}.`
                  : isLoggen ? "QR-koden fungerar för incheckning först när verksamheten är aktiverad." : "QR-koden fungerar för incheckning först när projektet är aktiverat."}
              </p>
            );
          })()}
        </div>
      </div>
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

function Field({ name, label, type = "text", required, defaultValue, labelAction }: { name: string; label: string; type?: string; required?: boolean; defaultValue?: string; labelAction?: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={name}>{label}{required && " *"}</Label>
        {labelAction}
      </div>
      <Input id={name} name={name} type={type} required={required} defaultValue={defaultValue} />
    </div>
  );
}
