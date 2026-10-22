import { beforeEach, expect, mock, test } from "bun:test";

let allowed = false;
mock.module("@/lib/consent", () => ({
  canTrack: async () => allowed,
  CONSENT_CHANGED_EVENT: "bl:consent-changed",
}));
const { trackRegistrationIntent, gtagEvent } = await import("./gtag");
const storage = new Map();
let events = [];

beforeEach(() => {
  allowed = true;
  storage.clear();
  events = [];
  Object.assign(globalThis, {
    window: {
      location: { hostname: "byggliggaren.com" },
      sessionStorage: {
        getItem: (key) => storage.get(key) ?? null,
        setItem: (key, value) => storage.set(key, value),
      },
      gtag: (...args) => events.push(args),
      addEventListener: () => {},
      setTimeout,
    },
    document: { querySelector: () => ({}) },
  });
});

const conversionEvents = () => events.filter(e => e[0] === "event" && e[1] === "ads_conversion_Registrering_1");

test("Google-taggen köar kommandon som Arguments så Google kan läsa registreringssignalen", async () => {
  window.gtag = undefined;
  window.dataLayer = [];
  const sent = await gtagEvent("ads_conversion_Registrering_1", { method: "google" });
  expect(sent).toBe(true);
  const event = window.dataLayer.find(entry => entry[0] === "event");
  expect(Object.prototype.toString.call(event)).toBe("[object Arguments]");
  expect(Array.isArray(event)).toBe(false);
  expect(event?.[1]).toBe("ads_conversion_Registrering_1");
  expect(event?.[2].send_to).toBe("G-4C0CYCLHKS");
});

test("ett nekat registreringsförsök skickas inte och återspelas inte efter samtycke", async () => {
  allowed = false;
  await trackRegistrationIntent("email_link");
  expect(conversionEvents()).toHaveLength(0);
  expect(storage.has("bl_registration_intent_sent")).toBe(false);
  allowed = true;
  expect(conversionEvents()).toHaveLength(0);
  await trackRegistrationIntent("email_link");
  expect(conversionEvents()).toHaveLength(1);
});

test("Google-start och begärd länk räknas högst en gång per session", async () => {
  await Promise.all([trackRegistrationIntent("google"), trackRegistrationIntent("email_link")]);
  await trackRegistrationIntent("email_link");
  expect(conversionEvents()).toHaveLength(1);
  expect(conversionEvents()[0]?.[2]).toEqual(expect.objectContaining({ send_to: "G-4C0CYCLHKS", method: "google" }));
});

test("Pizzaregistret skickar ingen Byggliggaren-registrering", async () => {
  for (const hostname of ["pizzaregistret.se", "www.pizzeriaregistret.se"]) {
    window.location.hostname = hostname;
    await trackRegistrationIntent("email_link");
  }
  expect(conversionEvents()).toHaveLength(0);
});

test("restaurangboken.se skickar ingen Byggliggaren-registrering", async () => {
  for (const hostname of ["restaurangboken.se", "www.restaurangboken.se"]) {
    window.location.hostname = hostname;
    await trackRegistrationIntent("email_link");
  }
  expect(conversionEvents()).toHaveLength(0);
});