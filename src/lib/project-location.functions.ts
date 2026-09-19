import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { ProjectWithLocation } from "@/lib/location.types";

const UUID_RE = /^[a-f0-9-]{36}$/;

async function geocodeAddress(query: string): Promise<{ lat: number; lng: number } | null> {
  if (!query.trim()) return null;
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`;
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Byggliggaren/1.0",
        "Accept-Language": "sv",
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { lat: string; lon: string }[];
    if (!data || data.length === 0) return null;
    const lat = parseFloat(data[0].lat);
    const lng = parseFloat(data[0].lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng };
  } catch {
    return null;
  }
}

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
      .select("id, address, city, owner_id")
      .eq("id", data.projectId)
      .maybeSingle();
    if (fetchErr) throw new Error(fetchErr.message);
    if (!project || project.owner_id !== userId) throw new Error("Du har inte behörighet att ändra projektet");

    let coords: { lat: number; lng: number } | null = null;
    if (data.captureLocation) {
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
