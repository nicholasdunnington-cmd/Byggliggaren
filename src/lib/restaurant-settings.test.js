import { describe, expect, test } from "bun:test";
import { schedulingEnabled, restaurantCompanyId, canNotifyRestaurantShift } from "./restaurant-settings";

describe("Restaurangbokens inställningar", () => {
  test("publicerat restaurangpass får mejlas av ansvarig", () => expect(canNotifyRestaurantShift({ site_brand: "personalloggen" }, true, true)).toBe(true));
  test("utkast får inte mejlas", () => expect(canNotifyRestaurantShift({ site_brand: "personalloggen" }, false, true)).toBe(false));
  test("obehörig får inte mejla personal", () => expect(canNotifyRestaurantShift({ site_brand: "personalloggen" }, true, false)).toBe(false));
  test("Pizzaregistret får inte restaurangens schemamejl", () => expect(canNotifyRestaurantShift({ site_brand: "pizza" }, true, true)).toBe(false));
  test("Byggliggaren får inte restaurangens schemamejl", () => expect(canNotifyRestaurantShift({ site_brand: "byggliggaren" }, true, true)).toBe(false));
  test("schemaläggning är standard", () => expect(schedulingEnabled({ site_brand: "personalloggen" })).toBe(true));
  test("enbart stämpelklocka stänger av schema", () => expect(schedulingEnabled({ site_brand: "personalloggen", scheduling_enabled: false })).toBe(false));
  test("Byggliggaren påverkas inte", () => expect(schedulingEnabled({ site_brand: "byggliggaren", scheduling_enabled: true })).toBe(false));
  test("Pizzaregistret påverkas inte", () => expect(schedulingEnabled({ site_brand: "pizza", scheduling_enabled: true })).toBe(false));
  test("personal tillhör verksamhetens företag utan företagsval", () => {
    expect(restaurantCompanyId([{ id: "other", name: "Annat", org_nr: "2" }, { id: "restaurant", name: "Restaurangen", org_nr: "1" }], { org_nr: "1" })).toBe("restaurant");
  });
});