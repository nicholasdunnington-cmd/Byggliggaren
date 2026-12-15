import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { ProjectWithLocation } from "@/lib/location.types";

import { z } from "zod";
import { validPosition } from "./project-map";

const UUID_RE = /^[a-f0-9-]{36}$/;

export const resolveProjectAddress = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ projectId: z.string().uuid(), address: z.string().trim().min(1).max(300), city: z.string().trim().max(100) }))
  .handler(async ({ data, context }) => {
    const { data: project } = await context.supabase.from("projects").select("id,owner_id").eq("id", data.projectId).maybeSingle();
    if (!project || project.owner_id !== context.userId) throw new Error("Du har inte behörighet att ändra projektet");
    const { geocodeAddress } = await import("./project-geocode.server");
    return geocodeAddress([data.address, data.city].filter(Boolean).join(", "));
  });

export const updateProjectLocationSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; captureLocation: boolean; radiusMeters: number; enforceLocation?: boolean }) => {
    if (!UUID_RE.test(data.projectId)) throw new Error("Ogiltigt projekt");
    const radius = Math.round(Number(data.radiusMeters) || 200);
    if (radius < 10 || radius > 10000) throw new Error("Radien måste vara mellan 10 och 10 000 meter");
    const enforce = data.enforceLocation === undefined ? undefined : !!data.enforceLocation;
    return {
      projectId: data.projectId,
      // Platsbegränsning kräver att positionen hämtas.
      captureLocation: enforce ? true : !!data.captureLocation,
      radiusMeters: radius,
      enforceLocation: enforce,
    };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Verify ownership
    const { data: project, error: fetchErr } = await supabase
      .from("projects")
      .select("id, address, city, owner_id, address_lat, address_lng")
      .eq("id", data.projectId)
      .maybeSingle();
    if (fetchErr) throw new Error(fetchErr.message);
    if (!project || project.owner_id !== userId) throw new Error("Du har inte behörighet att ändra projektet");

    let coords = validPosition(project.address_lat, project.address_lng);
    if (data.captureLocation && !coords) {
      const { geocodeAddress } = await import("./project-geocode.server");
      const query = [project.address, project.city].filter(Boolean).join(", ");
      coords = await geocodeAddress(query);
    }

    const update: Partial<ProjectWithLocation> = {
      capture_location: data.captureLocation,
      location_radius_meters: data.radiusMeters,
    };
    if (data.enforceLocation !== undefined) update.enforce_location = data.enforceLocation;
    if (coords) {
      update.address_lat = coords.lat;
      update.address_lng = coords.lng;
    }

    const { error } = await supabase
      .from("projects")
      .update(update as any)
      .eq("id", data.projectId);
    if (error) throw new Error(error.message);

    return { ok: true, geocoded: !!coords };
  });
