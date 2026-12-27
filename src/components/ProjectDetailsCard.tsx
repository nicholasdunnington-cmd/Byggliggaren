import { type ReactNode, useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { SKATTEVERKET_LINKS } from "@/lib/skatteverket-links";
import { getSiteBrand } from "@/lib/site-brand";
import { useAppMode } from "@/lib/app-mode";
import { OrgNrCompanyFields } from "@/components/OrgNrCompanyFields";
import { ProjectSubscriptionPanel } from "@/components/ProjectSubscriptionPanel";
import { FormDialogContent } from "@/components/FormDialogContent";
import { Dialog, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { CtaPill } from "@/components/CtaPill";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProjectAddressMap } from "./ProjectAddressMap";
import { savedFormPosition, validPosition } from "@/lib/project-map";
import type { ProjectWithLocation } from "@/lib/location.types";

/**
 * Projektets eller verksamhetens uppgifter med redigeringsformulär. Ett enda formulär för alla sajter:
 * Byggliggaren och Pizzaregistret visar det på översikten, Restaurangboken under Inställningar.
 */
export function ProjectDetailsCard({ id, project, open, onOpenChange, className, billing = true, formOnly = false }: {
  id: string;
  project: ProjectWithLocation;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
  /** Kostnad, nästa betalning och abonnemang; Restaurangboken har dem under Inställningar → Abonnemang. */
  billing?: boolean;
  /** Reuse the edit dialog without repeating the information panel in the native overview. */
  formOnly?: boolean;
}) {
  const qc = useQueryClient();
  const [mapAddress, setMapAddress] = useState(project.address ?? "");
  const [mapCity, setMapCity] = useState(project.city ?? "");
  useEffect(() => { if (open) { setMapAddress(project.address ?? ""); setMapCity(project.city ?? ""); } }, [open, project.address, project.city]);
  const setOpen = onOpenChange;
  const hostBrand = getSiteBrand();
  const storedBrand = (project as { site_brand?: string }).site_brand;
  const isPizza = hostBrand === "pizza" || storedBrand === "pizza";
  const isLoggen = hostBrand === "personalloggen" || storedBrand === "personalloggen";
  const isConstruction = !isPizza && !isLoggen;
  const hideBilling = useAppMode().native || !billing;
  const { data: latestReceiptOren } = useQuery({
    queryKey: ["project-latest-receipt", id],
    enabled: billing,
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
    if (!isPizza) {
      const position = savedFormPosition(f, payload.address === project.address && payload.city === project.city, validPosition(project.address_lat, project.address_lng));
      Object.assign(payload, { address_lat: position?.lat ?? null, address_lng: position?.lng ?? null });
    }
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
    <div className={className}>
          {!formOnly && <>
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
          {!hideBilling && <Row label="Månadskostnad" value={project.active || isExtraSite ? monthlyLabel : `${monthlyLabel} vid aktivering`} />}
          {!isExtraSite && !hideBilling && <Row label="Nästa betalning" value={nextPaymentLabel} />}

          {hideBilling ? null : isConstruction ? (
            <Link to="/projects/$id/abonnemang" params={{ id }} className="mt-3 inline-block text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">Abonnemang och avaktivering finns under Inställningar → Abonnemang</Link>
          ) : isExtraSite ? null : <ProjectSubscriptionPanel projectId={id} project={project} isPizza={isPizza || isLoggen} />}

          </>}
          <Dialog open={open} onOpenChange={setOpen}>
            {!formOnly && <DialogTrigger asChild>
              <button className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
                <Pencil className="h-3 w-3" /> {isPizza || isLoggen ? "Redigera verksamhet" : "Redigera projekt"}
              </button>
            </DialogTrigger>}
            <FormDialogContent className="flex h-[min(88dvh,44rem)] max-h-[calc(100dvh-1rem)] max-w-lg flex-col gap-0 overflow-hidden p-0">
              <DialogHeader className="shrink-0 border-b border-border bg-background px-4 pb-3 pt-4 text-left sm:px-6 sm:pt-5">
                <DialogTitle>{isPizza || isLoggen ? "Redigera verksamhet" : "Redigera projekt"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={onSave} className="flex min-h-0 flex-1 flex-col">
                <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
                  <Field name="name" label={isPizza ? "Pizzerians namn" : isLoggen ? "Verksamhetens namn" : "Projektnamn"} defaultValue={project.name} required />
                  <div className="grid grid-cols-2 gap-3" onChange={(e) => { const input = e.target as HTMLInputElement; if (input.name === "address") setMapAddress(input.value); if (input.name === "city") setMapCity(input.value); }}>
                    <Field name="address" label="Adress" defaultValue={project.address ?? ""} />
                    <Field name="city" label="Ort" defaultValue={project.city ?? ""} />
                  </div>
                  {!isPizza && <ProjectAddressMap key={`${mapAddress}|${mapCity}`} projectId={id} address={mapAddress} city={mapCity} initialPosition={mapAddress === (project.address ?? "") && mapCity === (project.city ?? "") ? validPosition(project.address_lat, project.address_lng) : null} brand={isLoggen ? "personalloggen" : "byggliggaren"} formFields />}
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

