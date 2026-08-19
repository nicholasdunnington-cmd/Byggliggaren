import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { CheckinQr, projectHasLogoQr } from "@/components/CheckinQr";
import { fetchProject } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Pencil, Printer, CalendarDays, Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";
import { createBillingPortalSession } from "@/utils/payments.functions";
import { getStripeEnvironment } from "@/lib/stripe";
import { updateProjectLocationSettings } from "@/lib/project-location.functions";
import type { ProjectWithLocation } from "@/lib/location.types";
import { PresenceBoard } from "@/components/PresenceBoard";

export const Route = createFileRoute("/projects/$id/")({
  component: Dashboard,
});

function Dashboard() {
  const { id } = useParams({ from: "/projects/$id/" });
  const qc = useQueryClient();
  const { data: rawProject, isLoading } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const project = rawProject as unknown as ProjectWithLocation | undefined;
  const [open, setOpen] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const openPortal = useServerFn(createBillingPortalSession);
  const updateLocation = useServerFn(updateProjectLocationSettings);

  const [captureLocation, setCaptureLocation] = useState(false);
  const [radiusMeters, setRadiusMeters] = useState(200);
  const [locationSaving, setLocationSaving] = useState(false);

  useEffect(() => {
    if (!project) return;
    setCaptureLocation(project.capture_location ?? false);
    setRadiusMeters(project.location_radius_meters ?? 200);
  }, [project?.capture_location, project?.location_radius_meters]);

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

  async function saveLocationSettings(nextCapture: boolean, nextRadius: number) {
    if (!project) return;
    setLocationSaving(true);
    try {
      const res = await updateLocation({
        data: { projectId: id, captureLocation: nextCapture, radiusMeters: nextRadius },
      });
      toast.success(res.geocoded ? "Platskontroll aktiverad och adressen geokodad" : "Inställningar sparade");
      await qc.invalidateQueries({ queryKey: ["project", id] });
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte spara platsinställningar");
    } finally {
      setLocationSaving(false);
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
      byggherre: String(f.get("byggherre") || "").trim(),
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

  return (
    <div className="space-y-6">
      <div className="border border-border rounded-md bg-card p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Status på arbetsplatsen</h2>
          <span className="text-xs text-muted-foreground">svensk tid</span>
        </div>
        <PresenceBoard projectId={id} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="border border-border rounded-md bg-card p-6">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">Projektinformation</h2>
          <Row label="Projektnamn" value={project.name} />
          <Row label="Adress" value={project.address} />
          <Row label="Ort" value={project.city} />
          <Row label="Byggherre" value={project.byggherre} />
          <Row label="Huvudentreprenör" value={project.huvudentreprenor} />
          <Row label="Org.nummer" value={project.org_nr} />
          <Row label="SKV ID" value={project.skv_id} />
          <Row label="Startdatum" value={project.start_date} />
          <Row label="Slutdatum" value={project.end_date} />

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
                      : " – förnyas därefter automatiskt med 249 kr/mån exkl. moms (311,25 kr inkl. moms)."
                    : ""}
                </p>
              )}

            </>
          )}


          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <button className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors">
                <Pencil className="h-3 w-3" /> Redigera projekt
              </button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Redigera projekt</DialogTitle></DialogHeader>
              <form onSubmit={onSave} className="space-y-3">
                <Field name="name" label="Projektnamn" defaultValue={project.name} required />
                <Field name="address" label="Adress" defaultValue={project.address ?? ""} />
                <Field name="city" label="Ort" defaultValue={project.city ?? ""} />
                <div className="grid grid-cols-2 gap-3">
                  <Field name="byggherre" label="Byggherre" defaultValue={project.byggherre ?? ""} />
                  <Field name="huvudentreprenor" label="Huvudentreprenör" defaultValue={project.huvudentreprenor ?? ""} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field name="org_nr" label="Org.nummer" defaultValue={project.org_nr ?? ""} />
                  <Field name="skv_id" label="SKV ID" defaultValue={project.skv_id ?? ""} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field name="start_date" label="Startdatum" type="date" defaultValue={project.start_date ?? ""} />
                  <Field name="end_date" label="Slutdatum" type="date" defaultValue={project.end_date ?? ""} />
                </div>
                <DialogFooter className="pt-2">
                  <CtaPill type="submit" size="sm">Spara</CtaPill>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="border border-border rounded-md bg-card p-6 flex flex-col items-center">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4 self-start">QR-kod</h2>
          <div className="bg-white p-4 border border-border rounded-sm">
            <CheckinQr value={checkinUrl} size={220} withLogo={projectHasLogoQr(project.created_at)} />
          </div>
          <a href={checkinUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline mt-3 break-all text-center">{checkinUrl}</a>
          <Link to="/projects/$id/print" params={{ id }} className="mt-4 w-full">
            <Button variant="outline" className="w-full"><Printer className="h-4 w-4 mr-2" />Skriv ut QR-skylt</Button>
          </Link>
        </div>
      </div>

      <div className="border border-border rounded-md bg-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <MapPin className="h-5 w-5 text-primary" />
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Platskontroll vid incheckning</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          När detta är aktiverat sparas arbetarens geografiska position vid varje incheckning.
          Positionen visas sedan i historiken utan att blockera incheckningen.
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-4">
          <div className="flex items-center gap-3">
            <Switch
              id="capture-location"
              checked={captureLocation}
              onCheckedChange={(checked) => {
                setCaptureLocation(checked);
                void saveLocationSettings(checked, radiusMeters);
              }}
              disabled={locationSaving}
            />
            <Label htmlFor="capture-location" className="font-medium">
              {captureLocation ? "Aktiverad" : "Inaktiverad"}
            </Label>
          </div>
          {captureLocation && (
            <div className="flex items-center gap-2">
              <Label htmlFor="radius" className="text-sm whitespace-nowrap">Tillåten avvikelse:</Label>
              <Input
                id="radius"
                type="number"
                min={10}
                max={10000}
                value={radiusMeters}
                onChange={(e) => setRadiusMeters(Number(e.target.value))}
                onBlur={() => saveLocationSettings(captureLocation, radiusMeters)}
                className="w-28"
                disabled={locationSaving}
              />
              <span className="text-sm text-muted-foreground">meter</span>
            </div>
          )}
        </div>
        {captureLocation && (
          <div className="text-xs text-muted-foreground">
            {project.address_lat && project.address_lng ? (
              <span>Projektadressen är geokodad ({project.address_lat.toFixed(5)}, {project.address_lng.toFixed(5)}).</span>
            ) : (
              <span>Projektadressen kunde inte geokodas automatiskt – avstånd visas inte förrän den finns.</span>
            )}
          </div>
        )}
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

function Field({ name, label, type = "text", required, defaultValue }: { name: string; label: string; type?: string; required?: boolean; defaultValue?: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}{required && " *"}</Label>
      <Input id={name} name={name} type={type} required={required} defaultValue={defaultValue} />
    </div>
  );
}
