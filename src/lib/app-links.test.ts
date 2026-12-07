import { describe, expect, it } from "vitest";
import {
  APPLE_APP_ID, appLinkTarget, appleAppSiteAssociation, isHandoffPath, mailLoginLink, mailLoginVerifyUrl, parseMailLogin,
} from "./app-links";

const TOKEN = "0123456789abcdef0123456789abcdef0123456789abcdef01234567";
const verify = (redirect: string, type = "magiclink") =>
  `https://ref.supabase.co/auth/v1/verify?redirect_to=${encodeURIComponent(redirect)}&token=${TOKEN}&type=${type}`;

describe("länkar som öppnar appen", () => {
  it("intyget pekar ut appen och bara incheckning och mejlinloggning", () => {
    const detail = appleAppSiteAssociation().applinks.details[0];
    expect(detail?.appIDs).toEqual([APPLE_APP_ID]);
    expect(detail?.components).toEqual([{ "/": "/checkin/*" }, { "/": "/mejl-inlogg" }]);
  });

  it("QR-skyltens länk och mejlets länk öppnas i appen", () => {
    expect(appLinkTarget("https://byggliggaren.com/checkin/abc-123")).toBe("/checkin/abc-123");
    expect(appLinkTarget("https://www.byggliggaren.com/checkin/abc?x=1")).toBe("/checkin/abc?x=1");
    expect(appLinkTarget(`https://byggliggaren.com/mejl-inlogg?t=${TOKEN}&k=magiclink`)).toBe(`/mejl-inlogg?t=${TOKEN}&k=magiclink`);
  });

  it("andra adresser, andra sajter och appens egen adress öppnar ingenting", () => {
    expect(appLinkTarget("https://byggliggaren.com/pris")).toBeNull();
    expect(appLinkTarget("https://byggliggaren.com/checkin/a/b")).toBeNull();
    expect(appLinkTarget("https://pizzaregistret.se/checkin/abc")).toBeNull();
    expect(appLinkTarget("https://byggliggaren.com.evil.se/checkin/abc")).toBeNull();
    expect(appLinkTarget("http://byggliggaren.com/checkin/abc")).toBeNull();
    expect(appLinkTarget("com.byggliggaren.app://login?code=x")).toBeNull();
    expect(appLinkTarget(null)).toBeNull();
  });
});

describe("inloggningslänken i mejlet", () => {
  it("görs om till Byggliggarens egen adress för inloggning och ny registrering", () => {
    expect(mailLoginLink(verify("https://byggliggaren.com/projekt"))).toBe(`https://byggliggaren.com/mejl-inlogg?t=${TOKEN}&k=magiclink&r=%2Fprojekt`);
    expect(mailLoginLink(verify("https://www.byggliggaren.com/login?next=fortnox", "signup"))).toBe(`https://www.byggliggaren.com/mejl-inlogg?t=${TOKEN}&k=signup&r=%2Flogin%3Fnext%3Dfortnox`);
  });

  it("lämnas orörd för andra sajter, andra mejltyper och avvikande länkar", () => {
    for (const url of [
      verify("https://restaurangboken.se/login"),
      verify("https://pizzaregistret.se/projekt"),
      verify("https://byggliggaren.lovable.app"),
      verify("https://byggliggaren.com/projekt", "recovery"),
      verify("https://byggliggaren.com/projekt", "invite"),
      `${verify("https://byggliggaren.com/projekt")}&extra=1`,
      "https://evil.example/auth/v1/verify?token=x&type=magiclink&redirect_to=https%3A%2F%2Fbyggliggaren.com",
      "inte en adress",
    ]) expect(mailLoginLink(url)).toBe(url);
  });

  it("webbläsaren får tillbaka exakt samma inloggningslänk som mejlet hade förut", () => {
    const original = verify("https://byggliggaren.com/login?next=fortnox");
    const page = new URL(mailLoginLink(original));
    const login = parseMailLogin(page.search);
    expect(login).toEqual({ token: TOKEN, type: "magiclink", next: "/login?next=fortnox" });
    expect(mailLoginVerifyUrl("https://ref.supabase.co", page.origin, login!)).toBe(original);
  });

  it("godtar bara återväg till en sida på samma webbplats", () => {
    expect(parseMailLogin(`?t=${TOKEN}&k=magiclink`)?.next).toBe("/projekt");
    expect(parseMailLogin(`?t=${TOKEN}&k=magiclink&r=https://evil.example`)).toBeNull();
    expect(parseMailLogin(`?t=${TOKEN}&k=magiclink&r=//evil.example`)).toBeNull();
    expect(parseMailLogin(`?t=${TOKEN}&k=recovery&r=/projekt`)).toBeNull();
    expect(parseMailLogin("?t=kort&k=magiclink")).toBeNull();
  });

  it("övergångssidorna mäts inte och visar ingen cookieruta", () => {
    expect(isHandoffPath("/mejl-inlogg")).toBe(true);
    expect(isHandoffPath("/app-login")).toBe(true);
    expect(isHandoffPath("/login")).toBe(false);
  });
});
