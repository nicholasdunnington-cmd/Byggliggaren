import { describe, expect, test } from "bun:test";
import { schedulingEnabled, restaurantCompanyId } from "./restaurant-settings";

describe("Restaurangbokens inställningar", () => {
  test("schemaläggning är standard", () => expect(schedulingEnabled({ site_brand: "personalloggen" })).toBe(true));
  test("enbart stämpelklocka stänger av schema", () => expect(schedulingEnabled({ site_brand: "personalloggen", scheduling_enabled: false })).toBe(false));
  test("Byggliggaren påverkas inte", () => expect(schedulingEnabled({ site_brand: "byggliggaren", scheduling_enabled: true })).toBe(false));
  test("Pizzaregistret påverkas inte", () => expect(schedulingEnabled({ site_brand: "pizza", scheduling_enabled: true })).toBe(false));
  test("personal tillhör verksamhetens företag utan företagsval", () => {
    expect(restaurantCompanyId([{ id: "other", name: "Annat", org_nr: "2" }, { id: "restaurant", name: "Restaurangen", org_nr: "1" }], { org_nr: "1" })).toBe("restaurant");
  });
});