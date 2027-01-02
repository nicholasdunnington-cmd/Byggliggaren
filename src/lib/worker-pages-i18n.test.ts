import { describe, expect, it } from "vitest";
import { LANGUAGES } from "./checkin-i18n";
import { WORKER_PAGES_KEYS, WORKER_PAGES_RAW, workerPagesDict } from "./worker-pages-i18n";

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join(",");

describe("arbetarens sidotexter (arbetsmiljöplan, telefonbok, dokument, skyddsrond, rekommendera)", () => {
  it("har varje text på alla språk i språkväljaren, utan tomma texter", () => {
    for (const { code } of LANGUAGES) {
      const row = WORKER_PAGES_RAW[code];
      expect(row.length, code).toBe(WORKER_PAGES_KEYS.length);
      row.forEach((text, i) => expect(text.trim().length, `${code}.${WORKER_PAGES_KEYS[i]}`).toBeGreaterThan(0));
    }
  });

  it("faller inte tillbaka på svenska eller engelska i något annat språk", () => {
    for (const { code } of LANGUAGES) {
      if (code === "sv" || code === "en") continue;
      const dict = workerPagesDict(code);
      for (const key of ["planTitle", "planConfirm", "planAccept", "phonebookCheckIn", "docsCheckIn", "roundCheckIn", "recSend"] as const) {
        expect(dict[key], `${code}.${key}`).not.toBe(workerPagesDict("sv")[key]);
        expect(dict[key], `${code}.${key}`).not.toBe(workerPagesDict("en")[key]);
      }
    }
  });

  it("behåller platshållarna för namn och e-post på alla språk", () => {
    for (const { code } of LANGUAGES) {
      const dict = workerPagesDict(code);
      expect(placeholders(dict.roundAs), code).toBe("{name}");
      expect(placeholders(dict.recSent), code).toBe("{email}");
    }
  });

  it("använder svenska för okänt språk", () => {
    expect(workerPagesDict("xx").planTitle).toBe("Godkänn arbetsmiljöplanen");
    expect(workerPagesDict("pl").phonebook).toBe("Książka telefoniczna");
  });
});

describe("platsmeddelanden på incheckningssidan", () => {
  it("är översatta: bara engelskan har de engelska texterna", async () => {
    const { DICTS } = await import("./checkin-i18n");
    for (const { code } of LANGUAGES) {
      if (code === "en") continue;
      for (const key of ["locationNote", "locationDenied", "locationError"] as const) {
        expect(DICTS[code][key], `${code}.${key}`).not.toBe(DICTS.en[key]);
        expect(DICTS[code][key].trim().length, `${code}.${key}`).toBeGreaterThan(0);
      }
    }
  });
});
