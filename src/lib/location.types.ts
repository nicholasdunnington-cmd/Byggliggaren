import type { Database } from "@/integrations/supabase/types";

export type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];
export type CheckInRow = Database["public"]["Tables"]["check_ins"]["Row"];

export type ProjectWithLocation = ProjectRow & {
  capture_location: boolean;
  enforce_location?: boolean;
  location_radius_meters: number;
  address_lat: number | null;
  address_lng: number | null;
};

export type CheckInWithLocation = CheckInRow & {
  lat: number | null;
  lng: number | null;
  location_accuracy: number | null;
};

export type LocationPayload = {
  lat?: number;
  lng?: number;
  accuracy?: number;
};

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371e3;
  const toRad = (n: number) => (n * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function locationStatus(
  row: Pick<CheckInWithLocation, "lat" | "lng">,
  project: Pick<ProjectWithLocation, "address_lat" | "address_lng" | "location_radius_meters">,
): "unknown" | "offsite" | "onsite" {
  if (!row.lat || !row.lng) return "unknown";
  if (!project.address_lat || !project.address_lng) return "unknown";
  const distance = haversineMeters(row.lat, row.lng, project.address_lat, project.address_lng);
  return distance <= project.location_radius_meters ? "onsite" : "offsite";
}
