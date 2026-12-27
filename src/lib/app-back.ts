/** Browser-safe: vart tillbakalänken under appens sidhuvud leder. Listan (projekt eller verksamheter) är appens startsida och saknar pil. */
export type AppBack = { label: string; to: "/projekt" } | { label: string; to: "/projects/$id" | "/projects/$id/tid" | "/projects/$id/installningar" | "/projects/$id/arbetsmiljo"; id: string } | null;

export function appBackTarget(pathname: string, brand?: string | null): AppBack {
  const restaurant = brand === "personalloggen";
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/projekt") return null;
  const project = /^\/projects\/([^/]+)(?:\/(.*))?$/.exec(path);
  if (brand === "byggliggaren" && project?.[1]) {
    const id = project[1];
    const section = project[2] ?? "";
    if (!section) return { label: "Alla projekt", to: "/projekt" };
    if (["timmar", "history", "inspection"].includes(section)) return { label: "Tid & liggare", to: "/projects/$id/tid", id };
    if (["dokument", "dagbok", "skyddsrond"].some(p => section === p || section.startsWith(p + "/"))) return { label: "Arbetsmiljö & dagbok", to: "/projects/$id/arbetsmiljo", id };
    if (["autologout", "access", "abonnemang", "integrationer", "fortnox", "bokio", "spiris", "skyddsrond-installningar"].some(p => section === p || section.startsWith(p + "/"))) return { label: "Inställningar", to: "/projects/$id/installningar", id };
    return { label: "Översikt", to: "/projects/$id", id };
  }
  if (restaurant && project?.[1]) {
    const id = project[1];
    const section = project[2] ?? "";
    if (!section) return { label: "Alla verksamheter", to: "/projekt" };
    if (["timmar", "history", "inspection", "loneunderlag"].includes(section)) return { label: "Tid & liggare", to: "/projects/$id/tid", id };
    if (["uppgifter", "incheckning", "funktioner", "autologout", "access", "abonnemang", "integrationer", "fortnox", "bokio", "spiris"].some((p) => section === p || section.startsWith(p + "/"))) return { label: "Inställningar", to: "/projects/$id/installningar", id };
    return { label: "Översikt", to: "/projects/$id", id };
  }
  const sign = /^\/projects\/([^/]+)\/print$/.exec(path);
  if (sign?.[1]) return { label: restaurant ? "Tillbaka till verksamheten" : "Tillbaka till projektet", to: "/projects/$id", id: sign[1] };
  return { label: restaurant ? "Alla verksamheter" : "Alla projekt", to: "/projekt" };
}
