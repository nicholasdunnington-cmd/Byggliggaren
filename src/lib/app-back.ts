/** Browser-safe: vart tillbakapilen i appens sidhuvud leder. Projektlistan är appens startsida och saknar pil. */
export type AppBack = { label: string; to: "/projekt" } | { label: string; to: "/projects/$id"; id: string } | null;

export function appBackTarget(pathname: string): AppBack {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/projekt") return null;
  const sign = /^\/projects\/([^/]+)\/print$/.exec(path);
  if (sign?.[1]) return { label: "Projektet", to: "/projects/$id", id: sign[1] };
  return { label: "Projekt", to: "/projekt" };
}
