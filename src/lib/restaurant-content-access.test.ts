import { describe, expect, it } from "vitest";
import { restaurantContentAvailable } from "./restaurant-content-access";

describe("Restaurant-only public content", () => {
  it("allows Restaurangboken's existing internal brand", () => {
    expect(restaurantContentAvailable("personalloggen", "restaurangboken.se")).toBe(true);
  });
  it("does not expose restaurant pages on Byggliggaren", () => {
    expect(restaurantContentAvailable("byggliggaren", "byggliggaren.com")).toBe(false);
  });
  it("does not expose restaurant pages on Pizzaregistret", () => {
    expect(restaurantContentAvailable("pizza", "pizzaregistret.se")).toBe(false);
  });
});