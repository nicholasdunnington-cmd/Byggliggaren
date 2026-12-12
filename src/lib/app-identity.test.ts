import { describe, expect, it } from "vitest";
import { APPS, appFor, appForHost, appleSignInReady, appNotActivatedText, appWebManagedText } from "./app-identity";
import { appBackTarget } from "./app-back";
import { appLoginReturnCode, appLoginReturnUrl } from "./app-browser-login";
import { appLinkTarget, appleAppIdForHost, appleAppSiteAssociation, mailLoginLink } from "./app-links";
import { detectAppMode } from "./app-mode";
import { WORKER_DICTS } from "./worker-i18n";

const CODE = "A".repeat(43);

describe("två appar: Byggliggaren och Restaurangboken", () => {
  it("ger varje adress sin egen app och pizzasajterna ingen", () => {
    expect(appForHost("byggliggaren.com")?.key).toBe("byggliggaren");
    expect(appForHost("www.restaurangboken.se")?.key).toBe("personalloggen");
    expect(appForHost("pizzaregistret.se")).toBeNull();
    expect(appForHost("restaurangboken.se.evil.test")).toBeNull();
    expect(appFor("pizza").key).toBe("byggliggaren");
  });

  it("intygar bara den egna appen på varje adress", () => {
    const restaurant = appleAppIdForHost("restaurangboken.se");
    expect(restaurant).toBe("9ANKGNBZ86.se.restaurangboken.app");
    expect(appleAppIdForHost("byggliggaren.com")).toBe("9ANKGNBZ86.com.byggliggaren.app");
    expect(appleAppIdForHost("pizzaregistret.se")).toBeNull();
    expect(JSON.stringify(appleAppSiteAssociation(restaurant ?? ""))).not.toMatch(/byggliggaren/i);
  });

  it("känner igen båda apparna på webbläsarnamnet", () => {
    const env = { userAgent: "Mozilla/5.0 (iPhone) RestaurangbokenApp/1", standalone: false, capacitorNative: false, previewOverride: null };
    expect(detectAppMode(env)).toEqual({ installed: true, native: true });
    expect(detectAppMode({ ...env, userAgent: "Mozilla/5.0 (iPhone) AnnanApp/1" }).native).toBe(false);
  });

  it("lämnar tillbaka inloggningen till appen som hör till sajten", () => {
    expect(appLoginReturnUrl(CODE, "personalloggen")).toBe(`se.restaurangboken.app://login?code=${CODE}`);
    expect(appLoginReturnUrl(CODE, "byggliggaren")).toBe(`com.byggliggaren.app://login?code=${CODE}`);
    expect(appLoginReturnUrl(CODE)).toBe(`com.byggliggaren.app://login?code=${CODE}`);
    expect(appLoginReturnCode(`se.restaurangboken.app://login?code=${CODE}`)).toBe(CODE);
    expect(appLoginReturnCode(`se.okand.app://login?code=${CODE}`)).toBeNull();
  });

  it("öppnar incheckningslänken i Restaurangbokens app men skriver inte om dess inloggningsmejl", () => {
    expect(appLinkTarget("https://restaurangboken.se/checkin/abc")).toBe("/checkin/abc");
    expect(appLinkTarget("https://pizzaregistret.se/checkin/abc")).toBeNull();
    const mail = `https://x.supabase.co/auth/v1/verify?token=${"t".repeat(20)}&type=magiclink&redirect_to=${encodeURIComponent("https://restaurangboken.se/login")}`;
    expect(mailLoginLink(mail)).toBe(mail);
  });

  it("nämner aldrig Byggliggaren eller byggord i Restaurangbokens app", () => {
    for (const text of [appWebManagedText("personalloggen"), appNotActivatedText("personalloggen")]) {
      expect(text).toContain("restaurangboken.se");
      expect(text).not.toMatch(/byggliggaren|projekt/i);
    }
    expect(appWebManagedText("byggliggaren")).toContain("byggliggaren.com");
    expect(appNotActivatedText("byggliggaren")).toBe("Incheckningen öppnar när projektet aktiverats på byggliggaren.com.");
    expect(APPS.personalloggen.name).toBe("Restaurangboken");
  });

  it("visar Apple-inloggning bara där Apple godkänner adressen", () => {
    expect(appleSignInReady("byggliggaren")).toBe(true);
    expect(appleSignInReady("personalloggen")).toBe(true);
    expect(appleSignInReady("pizza")).toBe(false);
  });

  it("kallar listan Alla verksamheter i Restaurangbokens app", () => {
    expect(appBackTarget("/projects/abc/team", "personalloggen")).toEqual({ label: "Alla verksamheter", to: "/projekt" });
    expect(appBackTarget("/projects/abc/print", "personalloggen")).toEqual({ label: "Tillbaka till verksamheten", to: "/projects/$id", id: "abc" });
    expect(appBackTarget("/projects/abc/team", "byggliggaren")).toEqual({ label: "Alla projekt", to: "/projekt" });
    expect(appBackTarget("/projekt", "personalloggen")).toBeNull();
  });

  it("har Restaurangbokens inloggningstexter på alla språk", () => {
    for (const [lang, dict] of Object.entries(WORKER_DICTS)) {
      for (const text of [dict.restaurantSiteBody, dict.restaurantManageBody]) expect(text.length, lang).toBeGreaterThan(5);
      // Rubriken är "Logga in", som är kort på flera språk (ryska: 5 tecken).
      expect(dict.restaurantManageTitle.length, lang).toBeGreaterThan(2);
    }
    expect(new Set(Object.values(WORKER_DICTS).map((d) => d.restaurantManageTitle)).size).toBeGreaterThanOrEqual(20);
  });
});
