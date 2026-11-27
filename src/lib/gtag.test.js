import { beforeEach, expect, mock, test } from "bun:test";

let allowed = false;
mock.module("@/lib/consent", () => ({
  canTrack: async () => allowed,
  CONSENT_CHANGED_EVENT: "bl:consent-changed",
}));
const { trackRegistrationIntent, gtagEvent, trackProjectPurchase, trackProjectCreated } = await import("./gtag");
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
      localStorage: {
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

const conversionEvents = () => events.filter(e => e[0] === "event" && e[1] === "Registrering");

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

test("ett nekat inloggningsförsök skickas inte och återspelas inte efter samtycke", async () => {
  allowed = false;
  await trackRegistrationIntent("email_link");
  expect(conversionEvents()).toHaveLength(0);
  expect(storage.has("bl_registration_intent_sent")).toBe(false);
  allowed = true;
  expect(conversionEvents()).toHaveLength(0);
  await trackRegistrationIntent("email_link");
  expect(conversionEvents()).toHaveLength(0);
  expect(named("login_intent")).toHaveLength(1);
});

test("Google-start och begärd länk ger aldrig Registrering eller sign_up", async () => {
  await Promise.all([trackRegistrationIntent("google"), trackRegistrationIntent("email_link")]);
  await trackRegistrationIntent("email_link");
  expect(conversionEvents()).toHaveLength(0);
  expect(named("ads_conversion_Registrering_1")).toHaveLength(0);
  expect(named("sign_up")).toHaveLength(0);
  expect(named("login_intent")).toHaveLength(1);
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
const named = (name) => events.filter(e => e[0] === "event" && e[1] === name);

test("betald aktivering skickas som köp med fakturans belopp, en gång per faktura", async () => {
  const invoice = { invoiceId: "in_test_1", amountMinor: 37375, currency: "sek" };
  expect(await trackProjectPurchase(invoice)).toBe(true);
  expect(await trackProjectPurchase(invoice)).toBe(false);
  expect(named("purchase")).toHaveLength(1);
  expect(named("purchase")[0][2]).toEqual(expect.objectContaining({ transaction_id: "in_test_1", value: 373.75, currency: "SEK" }));
});

test("gratisstart utan betalt belopp räknas aldrig som köp", async () => {
  expect(await trackProjectPurchase({ invoiceId: "in_test_2", amountMinor: 0, currency: "sek" })).toBe(false);
  expect(named("purchase")).toHaveLength(0);
});

test("köp och skapat projekt skickas inte från Restaurangboken", async () => {
  window.location.hostname = "www.restaurangboken.se";
  await trackProjectPurchase({ invoiceId: "in_test_3", amountMinor: 106125, currency: "sek" });
  await trackProjectCreated("p1");
  expect(named("purchase")).toHaveLength(0);
  expect(named("project_created")).toHaveLength(0);
});

test("skapat projekt skickas en gång per projekt och inte utan samtycke", async () => {
  allowed = false;
  expect(await trackProjectCreated("p2")).toBe(false);
  allowed = true;
  expect(await trackProjectCreated("p2")).toBe(true);
  expect(await trackProjectCreated("p2")).toBe(false);
  expect(named("project_created")).toHaveLength(1);
});

test("Registrering skickas vid första sparade egna projektet, inte vid inloggning", async () => {
  await trackRegistrationIntent("google");
  expect(conversionEvents()).toHaveLength(0);
  await trackProjectCreated("first-project", { id: "owner-1", previousOwnedCount: 0 });
  expect(conversionEvents()).toHaveLength(1);
  expect(conversionEvents()[0]?.[2]).toEqual({ send_to: "G-4C0CYCLHKS", method: "project_created" });
});

test("ytterligare egna projekt räknas inte som en ny Registrering", async () => {
  await trackProjectCreated("second-project", { id: "owner-1", previousOwnedCount: 1 });
  expect(named("project_created")).toHaveLength(1);
  expect(conversionEvents()).toHaveLength(0);
});

test("dubbla samtidiga projektanrop räknar en Registrering per ägare", async () => {
  const owner = { id: "owner-1", previousOwnedCount: 0 };
  await Promise.all([trackProjectCreated("p1", owner), trackProjectCreated("p1", owner)]);
  await trackProjectCreated("p2", owner);
  expect(conversionEvents()).toHaveLength(1);
  expect(named("project_created")).toHaveLength(2);
});

test("tomt projektsvar ger ingen Registrering", async () => {
  await trackProjectCreated("", { id: "owner-1", previousOwnedCount: 0 });
  expect(conversionEvents()).toHaveLength(0);
});

test("nekad projektregistrering återspelas inte vid senare samtycke", async () => {
  allowed = false;
  await trackProjectCreated("p1", { id: "owner-1", previousOwnedCount: 0 });
  allowed = true;
  expect(conversionEvents()).toHaveLength(0);
  expect(storage.has("bl_project_registration_sent_owner-1")).toBe(false);
});

test("andra varumärken skickar aldrig Byggliggarens Registrering från projekt", async () => {
  for (const hostname of ["pizzaregistret.se", "www.pizzeriaregistret.se", "restaurangboken.se", "personalloggen.se"]) {
    window.location.hostname = hostname;
    await trackProjectCreated("p1", { id: "owner-1", previousOwnedCount: 0 });
  }
  expect(conversionEvents()).toHaveLength(0);
});
