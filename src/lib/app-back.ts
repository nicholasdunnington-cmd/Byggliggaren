/** Browser-safe: vart tillbakalänken under appens sidhuvud leder. Listan (projekt eller verksamheter) är appens startsida och saknar pil. */
export type AppBack = { label: string; to: "/projekt" } | { label: string; to: "/projects/$id"; id: string } | null;

export function appBackTarget(pathname: string, brand?: string | null): AppBack {
  const restaurant = brand === "personalloggen";
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/projekt") return null;
  const sign = /^\/projects\/([^/]+)\/print$/.exec(path);
  if (sign?.[1]) return { label: restaurant ? "Tillbaka till verksamheten" : "Tillbaka till projektet", to: "/projects/$id", id: sign[1] };
  return { label: restaurant ? "Alla verksamheter" : "Alla projekt", to: "/projekt" };
}
