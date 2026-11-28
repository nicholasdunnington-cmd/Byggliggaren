// Restaurangboken: funktioner som kunden själv slår på eller av per verksamhetsställe.
// Webbläsarsäker – används av kom igång-guiden, översikten och Inställningar → Funktioner.

export type RestaurantFeatureKey = "scheduling" | "payroll" | "selfcheck" | "phonebook" | "location";

export type RestaurantFeature = {
  key: RestaurantFeatureKey;
  title: string;
  on: string;
  /** Visas i stället för beskrivningen när funktionen är avstängd. */
  off?: string;
};

export const RESTAURANT_FEATURES: RestaurantFeature[] = [
  {
    key: "scheduling",
    title: "Schema och passbyten",
    on: "Planera pass, publicera schemat i mobilen och låt personalen byta pass.",
    off: "Avstängt – enbart stämpelklocka och tidrapportering.",
  },
  {
    key: "payroll",
    title: "OB och löneunderlag",
    on: "Kvälls- och helgtimmar räknas ut, avvikelser mot schemat flaggas och underlaget exporteras till lön.",
  },
  {
    key: "selfcheck",
    title: "Egenkontroll för livsmedel",
    on: "Temperaturlogg och rutiner signeras med ett klick, avvikelser sparas med åtgärd och rapporten är klar vid inspektion.",
  },
  {
    key: "phonebook",
    title: "Telefonbok för personalen",
    on: "Incheckad personal ser kollegornas namn och nummer. Var och en godkänner delningen.",
  },
  {
    key: "location",
    title: "Platskontroll vid incheckning",
    on: "Mobilens position sparas när personalen checkar in och ut.",
  },
];

/** Ingår alltid – lagkrav eller grunden i tjänsten, går inte att stänga av. */
export const RESTAURANT_ALWAYS_INCLUDED = [
  "Personalliggare med QR-incheckning",
  "Arbetade timmar",
  "Inspektionsläge för Skatteverket",
];

type FeatureRow = {
  scheduling_enabled?: boolean | null;
  payroll_enabled?: boolean | null;
  phonebook_enabled?: boolean | null;
  capture_location?: boolean | null;
  selfcheck_enabled?: boolean | null;
};

/** Schema, löneunderlag och egenkontroll är på från start; telefonbok och platskontroll väljs till. */
export function restaurantFeatureState(p: FeatureRow | null | undefined): Record<RestaurantFeatureKey, boolean> {
  return {
    scheduling: p?.scheduling_enabled !== false,
    payroll: p?.payroll_enabled !== false,
    selfcheck: p?.selfcheck_enabled !== false,
    phonebook: p?.phonebook_enabled === true,
    location: p?.capture_location === true,
  };
}

export type GuideStepKey = "details" | "features" | "activate" | "staff" | "qr" | "schedule";

/** Stegen i kom igång-guiden. Schemasteget visas bara när schemat är påslaget. */
export function restaurantGuideSteps(s: {
  details: boolean;
  featuresChosen: boolean;
  active: boolean;
  staff: number;
  qrPrinted: boolean;
  scheduling: boolean;
  shifts: number;
}): { key: GuideStepKey; done: boolean }[] {
  return [
    { key: "details", done: s.details },
    { key: "features", done: s.featuresChosen },
    { key: "activate", done: s.active },
    { key: "staff", done: s.staff > 0 },
    { key: "qr", done: s.qrPrinted },
    ...(s.scheduling ? [{ key: "schedule" as const, done: s.shifts > 0 }] : []),
  ];
}
