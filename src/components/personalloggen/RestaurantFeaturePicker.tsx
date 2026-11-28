import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, Check, ClipboardCheck, Contact, Loader2, MapPin, Moon, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { updateProjectLocationSettings } from "@/lib/project-location.functions";
import {
  RESTAURANT_ALWAYS_INCLUDED,
  RESTAURANT_FEATURES,
  restaurantFeatureState,
  type RestaurantFeatureKey,
} from "@/lib/restaurant-features";

const ICONS: Record<RestaurantFeatureKey, typeof CalendarDays> = {
  scheduling: CalendarDays,
  payroll: Moon,
  selfcheck: ClipboardCheck,
  phonebook: Contact,
  location: MapPin,
};

type ProjectLike = {
  scheduling_enabled?: boolean | null;
  payroll_enabled?: boolean | null;
  phonebook_enabled?: boolean | null;
  capture_location?: boolean | null;
  selfcheck_enabled?: boolean | null;
  location_radius_meters?: number | null;
};

/** Klickbara kort där kunden väljer vilka funktioner verksamhetsstället ska använda. */
export function RestaurantFeaturePicker({ projectId, project, onChanged, showAlways = true }: {
  projectId: string;
  project: ProjectLike;
  onChanged?: () => void;
  showAlways?: boolean;
}) {
  const qc = useQueryClient();
  const saveLocation = useServerFn(updateProjectLocationSettings);
  const [busy, setBusy] = useState<RestaurantFeatureKey | null>(null);
  const state = restaurantFeatureState(project);

  async function toggle(key: RestaurantFeatureKey) {
    if (busy) return;
    const next = !state[key];
    setBusy(key);
    try {
      if (key === "location") {
        await saveLocation({
          data: {
            projectId,
            captureLocation: next,
            radiusMeters: project.location_radius_meters ?? 200,
            ...(next ? {} : { enforceLocation: false }),
          },
        });
      } else {
        const column = key === "scheduling" ? "scheduling_enabled" : key === "payroll" ? "payroll_enabled" : key === "selfcheck" ? "selfcheck_enabled" : "phonebook_enabled";
        const { error } = await supabase.from("projects").update({ [column]: next } as never).eq("id", projectId);
        if (error) throw error;
      }
      await qc.invalidateQueries({ queryKey: ["project", projectId] });
      const title = RESTAURANT_FEATURES.find((f) => f.key === key)?.title ?? "Funktionen";
      toast.success(`${title} ${next ? "är påslagen" : "är avstängd"}`);
      onChanged?.();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Kunde inte spara valet");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {RESTAURANT_FEATURES.map((f) => {
          const on = state[f.key];
          const Icon = ICONS[f.key];
          return (
            <button
              key={f.key}
              type="button"
              aria-pressed={on}
              disabled={busy !== null}
              onClick={() => toggle(f.key)}
              className={
                "flex w-full items-start gap-3 rounded-md border p-3 text-left transition-colors disabled:opacity-70 " +
                (on ? "border-primary bg-primary/5" : "border-border bg-background hover:bg-muted/50")
              }
            >
              <span className={"mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full " + (on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{f.title}</span>
                  <span className={"inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium " + (on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                    {busy === f.key ? <Loader2 className="h-3 w-3 animate-spin" /> : on ? <Check className="h-3 w-3" /> : null}
                    {on ? "På" : "Av"}
                  </span>
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{on || !f.off ? f.on : f.off}</span>
              </span>
            </button>
          );
        })}
      </div>
      {showAlways && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 font-medium text-foreground"><ShieldCheck className="h-3.5 w-3.5" />Ingår alltid:</span>
          {RESTAURANT_ALWAYS_INCLUDED.map((t) => <span key={t}>{t}</span>)}
        </p>
      )}
    </div>
  );
}
