import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CtaPill } from "@/components/CtaPill";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Clock, MapPin } from "lucide-react";
import { toast } from "sonner";
import { fetchProject } from "@/lib/queries";
import { getSiteBrand } from "@/lib/site-brand";
import { updateProjectLocationSettings } from "@/lib/project-location.functions";
import type { ProjectWithLocation } from "@/lib/location.types";

export const Route = createFileRoute("/projects/$id/autologout")({
  component: AutoLogout,
});

// 0 = måndag ... 6 = söndag
const DAYS = ["Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag", "Söndag"];

const TIME_OPTIONS: string[] = (() => {
  const out: string[] = [];
  for (let h = 0; h < 24; h++) {
    for (const m of [0, 30]) {
      out.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    }
  }
  return out;
})();

type Row = { weekday: number; enabled: boolean; time_local: string };

function AutoLogout() {
  const { id } = useParams({ from: "/projects/$id/autologout" });
  const [rows, setRows] = useState<Row[]>(
    DAYS.map((_, i) => ({ weekday: i, enabled: false, time_local: "18:00" })),
  );
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();
  const updateLocation = useServerFn(updateProjectLocationSettings);
  const { data: rawProject } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const project = rawProject as unknown as ProjectWithLocation | undefined;
  const [captureLocation, setCaptureLocation] = useState(false);
  const [radiusMeters, setRadiusMeters] = useState(200);
  const [locationSaving, setLocationSaving] = useState(false);
  const [enforceLocation, setEnforceLocation] = useState(false);
  const [enforceRadius, setEnforceRadius] = useState(500);
  const [enforceSaving, setEnforceSaving] = useState(false);

  useEffect(() => {
    if (!project) return;
    setCaptureLocation(project.capture_location ?? false);
    setRadiusMeters(project.location_radius_meters ?? 200);
    setEnforceLocation(project.enforce_location === true);
    if (project.enforce_location) {
      const r = project.location_radius_meters ?? 500;
      setEnforceRadius([500, 1000, 2000].includes(r) ? r : 500);
    }
  }, [project?.capture_location, project?.location_radius_meters, project?.enforce_location]);

  async function saveEnforceSettings(nextEnforce: boolean, nextRadius: number) {
    if (!project) return;
    setEnforceSaving(true);
    try {
      const res = await updateLocation({
        data: {
          projectId: id,
          captureLocation: nextEnforce ? true : captureLocation,
          radiusMeters: nextEnforce ? nextRadius : radiusMeters,
          enforceLocation: nextEnforce,
        },
      });
      if (nextEnforce) {
        setCaptureLocation(true);
        setRadiusMeters(nextRadius);
      }
      toast.success(
        nextEnforce
          ? res.geocoded
            ? "Platsbegränsning aktiverad och adressen geokodad"
            : "Platsbegränsning aktiverad"
          : "Platsbegränsning avstängd",
      );
      await qc.invalidateQueries({ queryKey: ["project", id] });
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte spara platsbegränsningen");
    } finally {
      setEnforceSaving(false);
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


  const { data, isLoading } = useQuery({
    queryKey: ["project_auto_checkout", id],
    queryFn: async (): Promise<Row[]> => {
      const { data, error } = await supabase
        .from("project_auto_checkout")
        .select("weekday, enabled, time_local")
        .eq("project_id", id);
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  useEffect(() => {
    if (!data) return;
    setRows(
      DAYS.map((_, i) => {
        const found = data.find((r) => r.weekday === i);
        return {
          weekday: i,
          enabled: found?.enabled ?? false,
          time_local: found?.time_local?.slice(0, 5) ?? "18:00",
        };
      }),
    );
  }, [data]);

  function update(weekday: number, patch: Partial<Row>) {
    setRows((prev) => prev.map((r) => (r.weekday === weekday ? { ...r, ...patch } : r)));
  }

  async function save() {
    setSaving(true);
    const { error } = await supabase
      .from("project_auto_checkout")
      .upsert(
        rows.map((r) => ({
          project_id: id,
          weekday: r.weekday,
          enabled: r.enabled,
          time_local: r.time_local,
        })),
        { onConflict: "project_id,weekday" },
      );
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Inställningarna sparade");
  }

  function applyToAllWeekdays(time: string) {
    setRows((prev) => prev.map((r) => (r.weekday <= 4 ? { ...r, enabled: true, time_local: time } : r)));
  }

  const enabledCount = rows.filter((r) => r.enabled).length;
  const anyEnabled = enabledCount > 0;



  return (
    <div className="max-w-2xl space-y-6">
      <div className="border border-border rounded-md bg-card p-6">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-1 flex items-center gap-2">
          <Clock className="h-4 w-4" /> Automatisk utcheckning
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          Funktionen är <strong>avstängd i grundutförandet</strong> och måste aktiveras av {getSiteBrand() === "byggliggaren" ? "projektadministratören" : "verksamhetens administratör"}.
          Slå på de veckodagar som ska ha automatisk utcheckning och välj tid – alla tider visas och registreras i svensk tid.
        </p>

        <div
          className={`mb-5 rounded-md border px-3 py-2 text-sm ${
            anyEnabled
              ? "border-success/30 bg-success/10 text-foreground"
              : "border-border bg-muted/40 text-muted-foreground"
          }`}
        >
          {anyEnabled
            ? `Aktiverad för ${enabledCount} ${enabledCount === 1 ? "dag" : "dagar"} i veckan.`
            : "Status: inaktiv – ingen automatisk utcheckning sker just nu."}
        </div>


        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground">Snabbval måndag–fredag:</span>
          {["16:00", "17:00", "18:00"].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => applyToAllWeekdays(t)}
              className="rounded-full border border-border px-2.5 py-1 hover:bg-muted transition-colors"
            >
              {t}
            </button>
          ))}
        </div>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Laddar…</p>
        ) : (
          <div className="divide-y divide-border">
            {rows.map((r) => (
              <div key={r.weekday} className="flex items-center gap-3 py-3">
                <Switch
                  checked={r.enabled}
                  onCheckedChange={(v) => update(r.weekday, { enabled: v })}
                  aria-label={`Automatisk utcheckning ${DAYS[r.weekday]}`}
                />
                <span className="text-sm font-medium flex-1">{DAYS[r.weekday]}</span>
                <Select
                  value={r.time_local}
                  onValueChange={(v) => update(r.weekday, { time_local: v })}
                  disabled={!r.enabled}
                >
                  <SelectTrigger className="w-[110px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    {TIME_OPTIONS.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
        )}

        <div className="pt-5">
          <CtaPill onClick={save} disabled={saving} size="sm">
            {saving ? "Sparar…" : "Spara inställningar"}
          </CtaPill>
        </div>

        <p className="text-xs text-muted-foreground mt-4">
          Automatisk utcheckning påverkar bara personer som är incheckade när tiden passeras.
          Alla utcheckningar loggas i historiken precis som manuella.
        </p>
      </div>

      <div className="border border-border rounded-md bg-card p-6">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-1 flex items-center gap-2">
          <MapPin className="h-4 w-4" /> Platskontroll vid incheckning
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          När detta är aktiverat sparas {getSiteBrand() === "byggliggaren" ? "arbetarens" : "medarbetarens"} geografiska position vid varje incheckning.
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
              disabled={locationSaving || !project}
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
            {project?.address_lat && project?.address_lng ? (
              <span>{getSiteBrand() === "byggliggaren" ? "Projektadressen" : "Verksamhetens adress"} är geokodad ({project.address_lat.toFixed(5)}, {project.address_lng.toFixed(5)}).</span>
            ) : (
              <span>{getSiteBrand() === "byggliggaren" ? "Projektadressen" : "Verksamhetens adress"} kunde inte geokodas automatiskt – avstånd visas inte förrän den finns.</span>
            )}
          </div>
        )}
      </div>

      <div className="border border-border rounded-md bg-card p-6">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-1 flex items-center gap-2">
          <MapPin className="h-4 w-4" /> Platsbegränsning incheckning
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          Funktionen är <strong>avstängd i grundutförandet</strong>. När den är aktiverad måste {getSiteBrand() === "byggliggaren" ? "arbetaren" : "medarbetaren"} befinna sig
          inom valt avstånd från {getSiteBrand() === "byggliggaren" ? "arbetsplatsen" : "verksamheten"} för att kunna checka in eller ut. Den som är för långt bort får ett
          informativt meddelande och registreringen stoppas.
        </p>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <Switch
              id="enforce-location"
              checked={enforceLocation}
              onCheckedChange={(checked) => {
                setEnforceLocation(checked);
                void saveEnforceSettings(checked, enforceRadius);
              }}
              disabled={enforceSaving || !project}
            />
            <Label htmlFor="enforce-location" className="font-medium">
              {enforceLocation ? "Aktiverad" : "Inaktiverad"}
            </Label>
          </div>
          {enforceLocation && (
            <div className="flex items-center gap-2">
              <Label className="text-sm whitespace-nowrap">Tillåtet avstånd:</Label>
              <Select
                value={String(enforceRadius)}
                onValueChange={(v) => {
                  const r = Number(v);
                  setEnforceRadius(r);
                  void saveEnforceSettings(true, r);
                }}
                disabled={enforceSaving}
              >
                <SelectTrigger className="w-[130px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="500">500 m</SelectItem>
                  <SelectItem value="1000">1 km</SelectItem>
                  <SelectItem value="2000">2 km</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
        {enforceLocation && (
          <p className="text-xs text-muted-foreground mt-4">
            {project?.address_lat && project?.address_lng
              ? `${getSiteBrand() === "byggliggaren" ? "Projektadressen" : "Verksamhetens adress"} är geokodad – avståndet räknas från den.`
              : `${getSiteBrand() === "byggliggaren" ? "Projektadressen kunde inte geokodas automatiskt. Kontrollera adressen i projektinställningarna" : "Verksamhetens adress kunde inte geokodas automatiskt. Kontrollera adressen i översikten"}, annars kan avståndet inte kontrolleras.`}
          </p>
        )}
      </div>
    </div>
  );
}
