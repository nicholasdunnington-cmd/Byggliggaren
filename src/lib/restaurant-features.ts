// Restaurangboken: funktioner som kunden själv slår på eller av per verksamhetsställe.
// Webbläsarsäker – används av kom igång-guiden och Inställningar → Funktioner.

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

export type GuideStepKey = "created" | "activate" | "checkin";

/**
 * Kom igång-guiden har tre steg: verksamheten finns redan, sedan aktivering och sist incheckningen
 * (utskriven QR-skylt, öppnad stämpelklocka eller en första incheckning). Funktionsval och uppgifter
 * ligger under Inställningar, så att aktiveringen inte drunknar bland andra val.
 */
export function restaurantGuideSteps(s: { active: boolean; checkinReady: boolean }): { key: GuideStepKey; done: boolean }[] {
  return [
    { key: "created", done: true },
    { key: "activate", done: s.active },
    { key: "checkin", done: s.checkinReady },
  ];
}

export type VenueStatusKey = "trial" | "active" | "paused" | "inactive";

/** Status i appens verksamhetskort: provmånad utan abonnemang, aktiv, pausad efter provmånad eller aldrig aktiverad. */
export function restaurantVenueStatus(p: { active?: boolean | null; restaurant_trial_end?: string | null; stripe_subscription_id?: string | null }): VenueStatusKey {
  if (p.active) return p.restaurant_trial_end && !p.stripe_subscription_id ? "trial" : "active";
  return p.restaurant_trial_end ? "paused" : "inactive";
}

/**
 * Gratis provmånad kan startas en gång per verksamhet, av ägaren, utan kort eller köp: bara för en
 * Restaurangboken-verksamhet som aldrig varit igång (ingen tidigare provmånad och inget abonnemang).
 */
export function canStartRestaurantTrial(
  p: { site_brand?: string | null; active?: boolean | null; restaurant_trial_end?: string | null; stripe_subscription_id?: string | null; parent_project_id?: string | null; owner_id?: string | null },
  userId: string | null | undefined,
): boolean {
  return p.site_brand === "personalloggen" && !p.active && !p.restaurant_trial_end && !p.stripe_subscription_id && !p.parent_project_id && !!userId && p.owner_id === userId;
}

/** Provmånadens längd i dagar; samma som vid automatisk start när verksamheten skapas. */
export const RESTAURANT_TRIAL_DAYS = 30;

/**
 * Appens kompakta kom igång-rad: visas bara för en aktiv verksamhet som ännu saknar stämplingar.
 * Första stämplingen döljer den på alla enheter; en inaktiv verksamhet får i stället beskedet högst upp.
 */
export function restaurantAppGuide(s: { active: boolean; checkInCount: number | undefined; checkinReady: boolean }): null | { done: number; total: number; next: "checkin" | "first-stamp" } {
  if (!s.active || s.checkInCount !== 0) return null;
  const steps = restaurantGuideSteps({ active: true, checkinReady: s.checkinReady });
  return { done: steps.filter((x) => x.done).length, total: steps.length, next: s.checkinReady ? "first-stamp" : "checkin" };
}
