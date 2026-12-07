import { describe, expect, it } from "vitest";
import { matchProfileCompany, parseWorkerProfile } from "./app-worker-profile";
import { notificationIdFor, reminderFireAt, rememberCheckoutIntent, stockholmTimeToUtc, takeCheckoutIntent } from "./app-checkout-notification";
import { nativePlugin } from "./native-bridge";

function memoryStore() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } };
}

describe("telefonens funktioner finns bara i appskalet", () => {
  it("vanlig webbläsare och äldre appversion utan funktionen ger null", () => {
    expect(nativePlugin("LocalNotifications", {})).toBeNull();
    const old = { Capacitor: { isNativePlatform: () => true, nativePromise: async () => ({}), PluginHeaders: [{ name: "SplashScreen" }] } };
    expect(nativePlugin("LocalNotifications", old)).toBeNull();
    expect(nativePlugin("SplashScreen", old)).not.toBeNull();
  });
});

describe("sparad arbetarprofil", () => {
  it("kräver namn och tål trasigt innehåll", () => {
    expect(parseWorkerProfile("inte json")).toBeNull();
    expect(parseWorkerProfile(JSON.stringify({ name: "  ", personalNumber: "199001010000" }))).toBeNull();
    expect(parseWorkerProfile(JSON.stringify({ name: " Anna Berg ", personalNumber: "199001010000", phone: 5 }))).toEqual({
      name: "Anna Berg", personalNumber: "199001010000", phone: "", role: "", companyName: "", companyOrgNr: "",
    });
  });
  it("väljer befintligt företag med samma namn, annars inget", () => {
    const profile = parseWorkerProfile(JSON.stringify({ name: "Anna", companyName: "Bergs  Bygg AB" }))!;
    const companies = [{ id: "a", name: "Annat AB" }, { id: "b", name: "bergs bygg ab" }];
    expect(matchProfileCompany(profile, companies)).toBe("b");
    expect(matchProfileCompany(profile, [{ id: "a", name: "Annat AB" }])).toBeNull();
  });
});

describe("notis om utcheckning i appen", () => {
  it("räknar svensk tid rätt vinter och sommar", () => {
    expect(stockholmTimeToUtc("2026-12-07", "17:00").toISOString()).toBe("2026-12-07T16:00:00.000Z");
    expect(stockholmTimeToUtc("2026-07-01", "17:00").toISOString()).toBe("2026-07-01T15:00:00.000Z");
  });
  it("visas vid projektets tid samma dag som incheckningen", () => {
    const checkedIn = new Date("2026-12-07T06:00:00Z"); // 07:00 svensk tid
    expect(reminderFireAt("17:00", checkedIn, new Date("2026-12-07T06:01:00Z"))?.toISOString()).toBe("2026-12-07T16:00:00.000Z");
  });
  it("visas inte för den som checkat in mindre än två timmar före, eller när tiden passerat", () => {
    expect(reminderFireAt("17:00", new Date("2026-12-07T14:30:00Z"), new Date("2026-12-07T14:31:00Z"))).toBeNull();
    expect(reminderFireAt("17:00", new Date("2026-12-07T06:00:00Z"), new Date("2026-12-07T16:05:00Z"))).toBeNull();
    expect(reminderFireAt("kl fem", new Date("2026-12-07T06:00:00Z"), new Date("2026-12-07T06:01:00Z"))).toBeNull();
  });
  it("ger samma nummer för samma projekt så att notisen ersätts", () => {
    const id = notificationIdFor("d621feee-8fe5-4eec-9b11-ea954d8785bc");
    expect(id).toBe(notificationIdFor("d621feee-8fe5-4eec-9b11-ea954d8785bc"));
    expect(Number.isInteger(id) && id > 0 && id < 2_147_483_647).toBe(true);
    expect(id).not.toBe(notificationIdFor("031a512f-b264-4896-b1ae-2eecc7c137c8"));
  });
  it("checkar ut en enda gång, bara för rätt person och arbetsplats och bara strax efter trycket", () => {
    const store = memoryStore();
    rememberCheckoutIntent({ token: "token-aaaa", employeeId: "e1", at: 1_000 }, store);
    expect(takeCheckoutIntent("token-bbbb", "e1", 2_000, store)).toBe(false);
    expect(takeCheckoutIntent("token-aaaa", "e2", 2_000, store)).toBe(false);
    expect(takeCheckoutIntent("token-aaaa", "e1", 2_000, store)).toBe(true);
    expect(takeCheckoutIntent("token-aaaa", "e1", 2_001, store)).toBe(false);
    rememberCheckoutIntent({ token: "token-aaaa", employeeId: "e1", at: 1_000 }, store);
    expect(takeCheckoutIntent("token-aaaa", "e1", 1_000 + 2 * 60_000 + 1, store)).toBe(false);
  });
});
