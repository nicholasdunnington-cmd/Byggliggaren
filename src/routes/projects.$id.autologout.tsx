import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { CtaPill } from "@/components/CtaPill";
import { CheckoutReminderSetting } from "@/components/CheckoutReminderSetting";
import { CardNumberRequirementSetting } from "@/components/CardNumberRequirementSetting";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Clock, MapPin } from "lucide-react";
import { toast } from "sonner";
import { fetchProject } from "@/lib/queries";
import { getSiteBrand } from "@/lib/site-brand";
import { updateProjectLocationSettings } from "@/lib/project-location.functions";
import { ProjectAddressMap } from "@/components/ProjectAddressMap";
import { validPosition } from "@/lib/project-map";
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
  const [locationSaving, setLocationSaving] = useState(false);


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
      <CheckoutReminderSetting project={rawProject as { id: string } | undefined} />
      <CardNumberRequirementSetting project={rawProject as { id: string } | undefined} />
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

      <LocationCheckCard
        project={project}
        saving={locationSaving}
        onSave={async (mode, radius) => {
          if (!project) return;
          setLocationSaving(true);
          try {
            const res = await updateLocation({
              data: {
                projectId: id,
                captureLocation: mode !== "off",
                radiusMeters: radius,
                enforceLocation: mode === "block",
              },
            });
            toast.success(
              mode === "off"
                ? "Platskontroll avstängd"
                : res.geocoded
                  ? "Platskontroll sparad och adressen geokodad"
                  : "Platskontroll sparad",
            );
            await qc.invalidateQueries({ queryKey: ["project", id] });
          } catch (e: any) {
            toast.error(e?.message ?? "Kunde inte spara platskontrollen");
          } finally {
            setLocationSaving(false);
          }
        }}
      />
    </div>
  );
}


type LocationMode = "off" | "log" | "block";

const LOG_RADII = [200, 500, 1000, 2000];
const BLOCK_RADII = [500, 1000, 2000];

function radiusLabel(m: number) {
  return m >= 1000 && m % 1000 === 0 ? `${m / 1000} km` : `${m} m`;
}

function LocationCheckCard({
  project,
  saving,
  onSave,
}: {
  project: ProjectWithLocation | undefined;
  saving: boolean;
  onSave: (mode: LocationMode, radius: number) => Promise<void>;
}) {
  const isBygg = getSiteBrand() === "byggliggaren";
  const qc = useQueryClient();
  const serverMode: LocationMode = project?.enforce_location
    ? "block"
    : project?.capture_location
      ? "log"
      : "off";
  const serverRadius = project?.location_radius_meters ?? 500;
  const [mode, setMode] = useState<LocationMode>(serverMode);
  const [radius, setRadius] = useState<number>(serverRadius);

  useEffect(() => {
    setMode(serverMode);
    setRadius(serverRadius);
  }, [serverMode, serverRadius]);

  const fitRadius = (m: LocationMode, r: number) =>
    m === "block" && !BLOCK_RADII.includes(r) ? (r < 500 ? 500 : BLOCK_RADII.find((x) => x >= r) ?? 2000) : r;

  function change(nextMode: LocationMode, nextRadius = radius) {
    const r = fitRadius(nextMode, nextRadius);
    setMode(nextMode);
    setRadius(r);
    void onSave(nextMode, r);
  }

  const radiusOptions = (mode === "block" ? BLOCK_RADII : LOG_RADII).slice();
  if (!radiusOptions.includes(radius)) radiusOptions.push(radius);
  radiusOptions.sort((a, b) => a - b);

  const place = isBygg ? "arbetsplatsen" : "verksamheten";
  const options: { value: Exclude<LocationMode, "off">; title: string; text: string }[] = [
    {
      value: "log",
      title: "Bara spara position",
      text: `Positionen sparas i historiken och visar om incheckningen skedde på plats. Ingen stoppas.`,
    },
    {
      value: "block",
      title: `Spärra utanför ${place}`,
      text: `Den som är för långt bort får ett meddelande och kan inte checka in eller ut.`,
    },
  ];

  return (
    <div className="border border-border rounded-md bg-card p-6">
      <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-1 flex items-center gap-2">
        <MapPin className="h-4 w-4" /> Platskontroll vid incheckning
      </h2>
      <p className="text-sm text-muted-foreground mb-4">
        Avstängd i grundutförandet. Slå på för att kontrollera var {isBygg ? "arbetaren" : "medarbetaren"} checkar in och ut.
      </p>

      <div className="flex items-center gap-3">
        <Switch
          id="location-check"
          checked={mode !== "off"}
          onCheckedChange={(checked) => change(checked ? "log" : "off")}
          disabled={saving || !project}
        />
        <Label htmlFor="location-check" className="font-medium">
          {mode === "off" ? "Av" : "På"}
        </Label>
      </div>

      {project && getSiteBrand() !== "pizza" && <div className="mt-4"><ProjectAddressMap key={`${project.address_lat}|${project.address_lng}|${project.address}|${project.city}`} projectId={project.id} address={project.address ?? ""} city={project.city ?? ""} initialPosition={validPosition(project.address_lat, project.address_lng)} brand={isBygg ? "byggliggaren" : "personalloggen"} {...(mode !== "off" ? { radius } : {})} onSave={async (p) => {
        const { error } = await supabase.from("projects").update({ address_lat: p.lat, address_lng: p.lng }).eq("id", project.id);
        if (error) throw error;
        await qc.invalidateQueries({ queryKey: ["project", project.id] });
      }} /></div>}
      {mode !== "off" && (
        <div className="mt-5 space-y-4">
          <div role="radiogroup" aria-label="Typ av platskontroll" className="grid gap-2">
            {options.map((o) => {
              const active = mode === o.value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={saving}
                  onClick={() => !active && change(o.value)}
                  className={`flex items-start gap-3 rounded-md border px-3 py-2.5 text-left transition-colors ${
                    active ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                      active ? "border-primary" : "border-muted-foreground/50"
                    }`}
                  >
                    {active && <span className="h-2 w-2 rounded-full bg-primary" />}
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-foreground">{o.title}</span>
                    <span className="block text-xs text-muted-foreground">{o.text}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <Label className="text-sm whitespace-nowrap">Tillåtet avstånd:</Label>
            <Select
              value={String(radius)}
              onValueChange={(v) => change(mode, Number(v))}
              disabled={saving}
            >
              <SelectTrigger className="w-[130px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {radiusOptions.map((r) => (
                  <SelectItem key={r} value={String(r)}>
                    {radiusLabel(r)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <p className="text-xs text-muted-foreground">
            {project?.address_lat && project?.address_lng
              ? `${isBygg ? "Projektadressen" : "Verksamhetens adress"} är geokodad – avståndet räknas från den.`
              : `${isBygg ? "Projektadressen kunde inte geokodas automatiskt. Kontrollera adressen i projektinställningarna" : "Verksamhetens adress kunde inte geokodas automatiskt. Kontrollera adressen i översikten"}, annars kan avståndet inte kontrolleras.`}
          </p>
        </div>
      )}
    </div>
  );
}
