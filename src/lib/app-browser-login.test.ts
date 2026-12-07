import { describe, expect, it } from "vitest";
import { APP_LOGIN_PENDING_MAX_AGE_MS, APP_LOGIN_TOKEN, appBrowserLoginAvailable, appLoginReturnCode, appLoginReturnUrl, isAppLoginPath, parseAppLoginPending, randomAppLoginToken, sha256Base64Url } from "./app-browser-login";
import { isProjectOwner } from "@/utils/payments.server";

describe("Google-inloggning i appen via telefonens webbläsare", () => {
  it("undantar endast appens webbläsarinloggning från mätning och cookieruta", () => {
    expect(isAppLoginPath("/app-login")).toBe(true);
    expect(isAppLoginPath("/app-login/")).toBe(true);
    expect(isAppLoginPath("/login")).toBe(false);
    expect(isAppLoginPath("/app-login-other")).toBe(false);
  });
  it("hemligheten och dess kontrollsumma har rätt form", async () => {
    const verifier = randomAppLoginToken();
    expect(verifier).toMatch(APP_LOGIN_TOKEN);
    expect(randomAppLoginToken()).not.toBe(verifier);
    // Känt värde: SHA-256 av "abc".
    expect(await sha256Base64Url("abc")).toBe("ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0");
  });
  it("tar bara emot koden från appens egen adress", () => {
    const code = randomAppLoginToken();
    expect(appLoginReturnCode(appLoginReturnUrl(code))).toBe(code);
    expect(appLoginReturnCode(`https://byggliggaren.com/login?code=${code}`)).toBeNull();
    expect(appLoginReturnCode(`com.byggliggaren.app://annat?code=${code}`)).toBeNull();
    expect(appLoginReturnCode("com.byggliggaren.app://login?code=kort")).toBeNull();
    expect(appLoginReturnCode(undefined)).toBeNull();
  });
  it("en påbörjad inloggning gäller i tio minuter och bara för Google eller Apple", () => {
    const challenge = randomAppLoginToken();
    const at = 1_000_000;
    const raw = JSON.stringify({ provider: "google", challenge, at });
    expect(parseAppLoginPending(raw, at + 60_000)).toEqual({ provider: "google", challenge, at });
    expect(parseAppLoginPending(raw, at + APP_LOGIN_PENDING_MAX_AGE_MS + 1)).toBeNull();
    expect(parseAppLoginPending(JSON.stringify({ provider: "github", challenge, at }), at)).toBeNull();
    expect(parseAppLoginPending(JSON.stringify({ provider: "google", challenge: "x", at }), at)).toBeNull();
    expect(parseAppLoginPending("inte json", at)).toBeNull();
  });
  it("visas bara i appversioner som har både webbläsarfönstret och återvägen", () => {
    const shell = (names: string[]) => ({ Capacitor: { isNativePlatform: () => true, nativePromise: async () => ({}), PluginHeaders: names.map((name) => ({ name })) } });
    expect(appBrowserLoginAvailable({})).toBe(false);
    expect(appBrowserLoginAvailable(shell(["Browser"]))).toBe(false);
    expect(appBrowserLoginAvailable(shell(["Browser", "App"]))).toBe(true);
  });
});

describe("abonnemanget hanteras bara av projektets ägare", () => {
  it("inbjuden medlem och saknad ägare nekas", () => {
    expect(isProjectOwner("u1", "u1")).toBe(true);
    expect(isProjectOwner("u1", "u2")).toBe(false);
    expect(isProjectOwner(null, null)).toBe(false);
    expect(isProjectOwner("", "")).toBe(false);
  });
});
