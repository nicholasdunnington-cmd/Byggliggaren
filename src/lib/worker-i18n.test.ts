import { describe, expect, it } from "vitest";
import { LANGUAGES } from "./checkin-i18n";
import { WORKER_DICTS, fillWorkerText, workerDict } from "./worker-i18n";

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join(",");

describe("arbetarens texter", () => {
  it("finns på alla språk i språkväljaren, utan tomma texter", () => {
    for (const { code } of LANGUAGES) {
      const dict = WORKER_DICTS[code];
      expect(dict, code).toBeTruthy();
      for (const [key, value] of Object.entries(dict)) expect(value.trim().length, `${code}.${key}`).toBeGreaterThan(0);
    }
  });

  it("faller inte tillbaka på engelska: bara engelskan har de engelska texterna", () => {
    const en = WORKER_DICTS.en;
    for (const { code } of LANGUAGES) {
      if (code === "en") continue;
      const dict = WORKER_DICTS[code];
      for (const key of ["siteTitle", "scanCta", "manageTitle", "sendLink", "completeDetails", "saveOnPhone", "completeTitle", "identityHint"] as const) {
        expect(dict[key], `${code}.${key}`).not.toBe(en[key]);
      }
    }
  });

  it("behåller platshållarna för avstånd, kö och sajtnamn på alla språk", () => {
    for (const { code } of LANGUAGES) {
      for (const key of ["tooFar", "offlineIn", "offlineOut", "happy", "switchBody"] as const) {
        expect(placeholders(WORKER_DICTS[code][key]), `${code}.${key}`).toBe(placeholders(WORKER_DICTS.sv[key]));
      }
    }
  });

  it("fyller i värden och använder svenska för okänt språk", () => {
    expect(fillWorkerText(WORKER_DICTS.sv.tooFar, { m: 812, km: "500 m" })).toBe("Du är för långt från arbetsplatsen (ca 812 meter). In- och utcheckning kan bara göras inom 500 m från arbetsplatsen.");
    expect(workerDict("xx").siteTitle).toBe("På arbetsplatsen");
    expect(workerDict("pl").scanCta).toBe("Zeskanuj kod QR miejsca pracy");
  });
});
