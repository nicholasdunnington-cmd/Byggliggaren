import { describe, expect, test } from "bun:test";
import { assertRestaurantPrice, restaurantCheckoutTrialEnd, restaurantTrialEnd, restaurantReceiptState, restaurantTrialIsActive, RESTAURANT_MONTHLY_GROSS_ORE } from "./restaurant-payment-rules";

const price = { active: true, currency: "sek", unit_amount: 84900, recurring: { interval: "month", interval_count: 1 } };
describe("Restaurangbokens betalregler", () => {
  test("849 kr exklusive moms accepteras", () => expect(() => assertRestaurantPrice(price)).not.toThrow());
  test("fel pris stoppas", () => expect(() => assertRestaurantPrice({ ...price, unit_amount: 69900 })).toThrow());
  test("månadsbetalning krävs", () => expect(() => assertRestaurantPrice({ ...price, recurring: { interval: "year", interval_count: 1 } })).toThrow());
  test("svenska kronor krävs", () => expect(() => assertRestaurantPrice({ ...price, currency: "eur" })).toThrow());
  test("849 kr plus 25 procent moms blir 1061,25 kr", () => expect(RESTAURANT_MONTHLY_GROSS_ORE).toBe(84900 * 1.25));
  test("gratisperioden varar 30 dagar", () => expect(restaurantTrialEnd(1000000, null)).toBe(3592000));
  test("framtida start ger 30 gratis dagar från start", () => expect(restaurantTrialEnd(1000000, 2000000)).toBe(4592000));
  test("aktiv gratismånad avslutar synk utan faktura", () => expect(restaurantTrialIsActive({ status: "trialing", trial_end: 2000000 }, 1000000)).toBe(true));
  test("förbrukad gratisperiod är inte aktiv", () => expect(restaurantTrialIsActive({ status: "trialing", trial_end: 1000000 }, 1000000)).toBe(false));
  test("nollfaktura är ingen betalning", () => expect(restaurantReceiptState({ status: "paid", amount_paid: 0 })).toBe("pending"));
  test("obetald faktura skapar inget betalt kvitto", () => expect(restaurantReceiptState({ status: "open", amount_paid: 0 })).toBe("pending"));
  test("betald faktura får kvitto", () => expect(restaurantReceiptState({ status: "paid", amount_paid: 106125 })).toBe("paid"));
});
describe("automatisk provmånad vid skapande", () => {
  test("webbköp behåller slutdatumet och ignorerar senare projektstart", () => expect(restaurantCheckoutTrialEnd(1000000, new Date(2000000 * 1000).toISOString(), 3000000)).toBe(2000000));
  test("förbrukad provmånad ger ingen ny gratisperiod", () => expect(restaurantCheckoutTrialEnd(2000000, new Date(1000000 * 1000).toISOString(), null)).toBeUndefined());
  test("mindre än två dygn kvar ger direkt betalning, inte ny provmånad", () => expect(restaurantCheckoutTrialEnd(1000000, new Date(1100000 * 1000).toISOString(), null)).toBeUndefined());
  test("befintliga verksamheters tidigare erbjudande behålls", () => expect(restaurantCheckoutTrialEnd(1000000, null, null)).toBe(3592000));
});
