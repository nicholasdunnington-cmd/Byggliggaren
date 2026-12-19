/**
 * Browser-safe: de appar som finns i App Store/Google Play. Varje app är ett skal runt sin egen webbplats,
 * så namn, adress och appens ID hålls ihop här. Pizzaregistret har ingen app.
 */
export type AppKey = "byggliggaren" | "personalloggen" | "entreprenadkoll";
export type AppIdentity = {
  key: AppKey;
  /** Namnet under ikonen och i texter. */
  name: string;
  /** Webbplatsen där konto, aktivering och abonnemang hanteras. */
  site: string;
  /** Appens ID hos Apple/Google; används också som appens egen adress (id://login). */
  appId: string;
  /** Adresser vars länkar får öppna appen. */
  hosts: readonly string[];
  /** Vad kunden skapar i tjänsten, i bestämd form ental. */
  unit: string;
};

/** Valverick AB:s team hos Apple; gemensamt för båda apparna. */
export const APPLE_TEAM_ID = "9ANKGNBZ86";

export const APPS: Record<AppKey, AppIdentity> = {
  byggliggaren: { key: "byggliggaren", name: "Byggliggaren", site: "byggliggaren.com", appId: "com.byggliggaren.app", hosts: ["byggliggaren.com", "www.byggliggaren.com"], unit: "projektet" },
  personalloggen: { key: "personalloggen", name: "Restaurangboken", site: "restaurangboken.se", appId: "se.restaurangboken.app", hosts: ["restaurangboken.se", "www.restaurangboken.se"], unit: "verksamheten" },
  entreprenadkoll: { key: "entreprenadkoll", name: "Entreprenadkoll", site: "entreprenadkoll.se", appId: "se.entreprenadkoll.app", hosts: ["entreprenadkoll.se", "www.entreprenadkoll.se"], unit: "jobbet" },
};

/** Appen som hör till en sajt. Sajter utan egen app (pizza) får Byggliggarens uppgifter, precis som förut. */
export function appFor(brand: string | null | undefined): AppIdentity {
  return brand === "personalloggen" ? APPS.personalloggen : brand === "entreprenadkoll" ? APPS.entreprenadkoll : APPS.byggliggaren;
}

const cleanHost = (host: string) => host.trim().toLowerCase().replace(/:\d+$/, "");

/** Appen vars länkar adressen får öppna, eller null för alla andra adresser. */
export function appForHost(host: string): AppIdentity | null {
  const h = cleanHost(host);
  return Object.values(APPS).find((app) => app.hosts.includes(h)) ?? null;
}

/** Appen som äger en egen adress av typen id://login. */
export function appForScheme(scheme: string): AppIdentity | null {
  return Object.values(APPS).find((app) => app.appId === scheme.toLowerCase()) ?? null;
}

/** Neutral text i appen där webben visar aktivering, priser eller köp (Apples regler för köp utanför appen). */
export function appWebManagedText(brand: string | null | undefined): string {
  const app = appFor(brand);
  return app.key === "personalloggen"
    ? `Nya verksamheter får automatiskt en provmånad. Fortsatt användning och abonnemang hanteras på ${app.site}. Ingen betalning görs i appen.`
    : `Aktivering och abonnemang hanteras via webbplatsen ${app.site}. När projektet är aktiverat syns det automatiskt här i appen.`;
}

/** Kort besked överst i något som inte är aktiverat: vad som väntar och var det görs, utan pris eller köpknapp. */
export function appNotActivatedText(brand: string | null | undefined): string {
  const app = appFor(brand);
  return app.key === "personalloggen"
    ? `Verksamheten är inte aktiv. Fortsatt användning hanteras på ${app.site}.`
    : `Incheckningen öppnar när ${app.unit} aktiverats på ${app.site}.`;
}

/**
 * Apple godkänner bara inloggning från adresser som lagts in hos Apple (Return URLs). Både Byggliggaren och
 * Restaurangboken är godkända under Valverick; Pizzaregistret har aldrig Apple-inloggning.
 */
const APPLE_SIGN_IN_READY: Record<AppKey, boolean> = { byggliggaren: true, personalloggen: true, entreprenadkoll: true };

/** Om "Fortsätt med Apple" ska visas på sajten. Pizzaregistret har aldrig Apple-inloggning. */
export function appleSignInReady(brand: string | null | undefined): boolean {
  return brand === "pizza" ? false : APPLE_SIGN_IN_READY[appFor(brand).key];
}
