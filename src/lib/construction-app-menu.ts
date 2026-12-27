export type ConstructionMenuSection = "overview" | "time" | "work" | "settings";

const overview = [
  { to: "/projects/$id/live", label: "På plats", description: "Incheckade just nu", icon: "people" },
  { to: "/projects/$id/team", label: "Personer & företag", description: "Personal och entreprenörer", icon: "team" },
  { to: "/projects/$id/tid", label: "Tid & liggare", description: "Historik, timmar och inspektion", icon: "time" },
  { to: "/projects/$id/arbetsmiljo", label: "Arbetsmiljö & dagbok", description: "Dokument, dagbok och skyddsrond", icon: "work" },
  { to: "/projects/$id/installningar", label: "Inställningar", description: "Regler, behörigheter och status", icon: "settings" },
  { to: "/projects/$id/print", label: "QR-skylt", description: "Visa och dela skylten", icon: "qr" },
] as const;
const time = [
  { to: "/projects/$id/history", label: "Historik", description: "In- och utcheckningar", icon: "history" },
  { to: "/projects/$id/timmar", label: "Arbetade timmar", description: "Summering och underlag", icon: "time" },
  { to: "/projects/$id/inspection", label: "Inspektion", description: "Personalliggare vid kontroll", icon: "inspection" },
] as const;
const work = [
  { to: "/projects/$id/dokument", label: "Arbetsmiljö & dokument", description: "Plan och handlingar", icon: "work" },
  { to: "/projects/$id/dagbok", label: "Entreprenaddagbok", description: "Dagens noteringar och foton", icon: "diary" },
  { to: "/projects/$id/skyddsrond", label: "Skyddsrond", description: "Rundor och avvikelser", icon: "inspection" },
] as const;
const settings = [
  { to: "/projects/$id/autologout", label: "Stämpelklocka", description: "Utcheckning och platskontroll", icon: "time" },
  { to: "/projects/$id/integrationer", label: "Integrationer", description: "Bokföring och lönesystem", icon: "integration" },
  { to: "/projects/$id/access", label: "Behörigheter", description: "Projektets administratörer", icon: "access" },
  { to: "/projects/$id/skyddsrond-installningar", label: "Roller & påminnelser", description: "Inställningar för skyddsrond", icon: "inspection" },
  { to: "/projects/$id/abonnemang", label: "Abonnemang", description: "Projektets status", icon: "status" },
] as const;

/** Presentation only: the destination pages retain their existing access and entitlement checks. */
export function constructionMenuItems(section: ConstructionMenuSection, industry: string | null | undefined, addonActive: boolean) {
  const building = (industry ?? "bygg") === "bygg";
  if (section === "overview") return overview.filter(item => item.to !== "/projects/$id/arbetsmiljo" || building);
  if (section === "time") return [...time];
  if (section === "work") return building ? [...work] : [];
  return settings.filter(item => item.to !== "/projects/$id/skyddsrond-installningar" || (building && addonActive));
}

export const constructionMenuTitles = {
  overview: "Projektmeny", time: "Tid & liggare", work: "Arbetsmiljö & dagbok", settings: "Inställningar",
} as const;