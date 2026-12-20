import { describe, expect, test } from "vitest";
import { isReservedTestEmail } from "./test-email";
import { adminNotificationFrom, notificationBrandFromUrls } from "./admin-notification-rules";

describe("spärr för testadresser", () => {
  test.each(["login-monitor@example.com", "test@EXAMPLE.org", "a@mail.example.net", "bot@scan.test", "x@host.invalid"])("%s spärras", (email) => {
    expect(isReservedTestEmail(email)).toBe(true);
  });
  test.each(["nicholas.dunnington@gmail.com", "info@exampleforetag.se", "anna@contest.se", "per@example.se", "", null])("%s släpps igenom", (email) => {
    expect(isReservedTestEmail(email)).toBe(false);
  });
});

describe("notisen kommer från den sajt där det hände", () => {
  test("registrering på Restaurangboken", () => expect(notificationBrandFromUrls(["https://x.supabase.co/auth/v1/verify?redirect_to=https%3A%2F%2Frestaurangboken.se%2Flogin"])).toBe("personalloggen"));
  test("registrering på Entreprenadkoll", () => expect(notificationBrandFromUrls(["https://www.entreprenadkoll.se/logga-in"])).toBe("entreprenadkoll"));
  test("registrering på Pizzaregistret", () => expect(notificationBrandFromUrls([null, "https://pizzeriaregistret.se/login"])).toBe("pizza"));
  test("registrering på Byggliggaren", () => expect(notificationBrandFromUrls(["https://byggliggaren.com/login"])).toBe("byggliggaren"));
  test("avsändarnamnet följer sajten", () => {
    expect(adminNotificationFrom("personalloggen")).toBe("Restaurangboken <noreply@byggliggaren.com>");
    expect(adminNotificationFrom("entreprenadkoll")).toBe("Entreprenadkoll <noreply@byggliggaren.com>");
    expect(adminNotificationFrom(undefined)).toBe("Byggliggaren <noreply@byggliggaren.com>");
  });
});
