import { describe, expect, test } from "bun:test";
import { schedulingEnabled, restaurantCompanyId, canNotifyRestaurantShift, canWelcomeRestaurantStaff, shouldOfferStaffWelcome } from "./restaurant-settings";

describe("Restaurangbokens inställningar", () => {
  test("publicerat restaurangpass får mejlas av ansvarig", () => expect(canNotifyRestaurantShift({ site_brand: "personalloggen" }, true, true)).toBe(true));
  test("utkast får inte mejlas", () => expect(canNotifyRestaurantShift({ site_brand: "personalloggen" }, false, true)).toBe(false));
  test("obehörig får inte mejla personal", () => expect(canNotifyRestaurantShift({ site_brand: "personalloggen" }, true, false)).toBe(false));
  test("Pizzaregistret får inte restaurangens schemamejl", () => expect(canNotifyRestaurantShift({ site_brand: "pizza" }, true, true)).toBe(false));
  test("Byggliggaren får inte restaurangens schemamejl", () => expect(canNotifyRestaurantShift({ site_brand: "byggliggaren" }, true, true)).toBe(false));
  test("ny restaurangpersonal med e-post får välkomstmejl från ansvarig", () => expect(canWelcomeRestaurantStaff({ site_brand: "personalloggen" }, true, "alex@example.se")).toBe(true));
  test("utan e-postadress skickas inget välkomstmejl", () => expect(canWelcomeRestaurantStaff({ site_brand: "personalloggen" }, true, "")).toBe(false));
  test("obehörig kan inte skicka välkomstmejl", () => expect(canWelcomeRestaurantStaff({ site_brand: "personalloggen" }, false, "alex@example.se")).toBe(false));
  test("Byggliggaren och Pizzaregistret får inget välkomstmejl", () => {
    expect(canWelcomeRestaurantStaff({ site_brand: "byggliggaren" }, true, "alex@example.se")).toBe(false);
    expect(canWelcomeRestaurantStaff({ site_brand: "pizza" }, true, "alex@example.se")).toBe(false);
  });
  test("välkomstmejl erbjuds när e-post fylls i första gången, inte när den byts", () => {
    expect(shouldOfferStaffWelcome("", "alex@example.se")).toBe(true);
    expect(shouldOfferStaffWelcome("gammal@example.se", "alex@example.se")).toBe(false);
    expect(shouldOfferStaffWelcome("", " ")).toBe(false);
  });
  test("schemaläggning är standard", () => expect(schedulingEnabled({ site_brand: "personalloggen" })).toBe(true));
  test("enbart stämpelklocka stänger av schema", () => expect(schedulingEnabled({ site_brand: "personalloggen", scheduling_enabled: false })).toBe(false));
  test("Byggliggaren påverkas inte", () => expect(schedulingEnabled({ site_brand: "byggliggaren", scheduling_enabled: true })).toBe(false));
  test("Pizzaregistret påverkas inte", () => expect(schedulingEnabled({ site_brand: "pizza", scheduling_enabled: true })).toBe(false));
  test("personal tillhör verksamhetens företag utan företagsval", () => {
    expect(restaurantCompanyId([{ id: "other", name: "Annat", org_nr: "2" }, { id: "restaurant", name: "Restaurangen", org_nr: "1" }], { org_nr: "1" })).toBe("restaurant");
  });
});