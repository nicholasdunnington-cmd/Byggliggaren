import { describe, expect, it } from "vitest";
import { ekAddressSearchInput, ekAddressSuggestions } from "./ek-address";

const address = (properties: Record<string, unknown>) => ({ properties: { countrycode: "SE", street: "Sveavägen", housenumber: "10", city: "Stockholm", ...properties } });
describe("Adressförslag för Entreprenadkoll", () => {
  it("fyller en faktisk gata, nummer och ort utan ROT-uppgifter", () => {
    expect(ekAddressSuggestions({ features: [address({})] })).toEqual([{ address: "Sveavägen 10, Stockholm", street: "Sveavägen 10", locality: "Stockholm" }]);
  });
  it("föreslår en gata utan att hitta på husnummer", () => {
    expect(ekAddressSuggestions({ features: [{ properties: { countrycode: "SE", type: "street", name: "Storgatan", city: "Umeå" } }] })[0]?.address).toBe("Storgatan, Umeå");
  });
  it("visar enbart svenska adresser, inga dubbletter eller rena orter", () => {
    expect(ekAddressSuggestions({ features: [address({}), address({}), address({ countrycode: "NO" }), { properties: { countrycode: "SE", type: "city", name: "Nacka" } }, null] })).toHaveLength(1);
  });
  it("begränsar listan och accepterar tomma eller felaktiga svar", () => {
    expect(ekAddressSuggestions({ features: Array.from({ length: 10 }, (_, i) => address({ housenumber: String(i) })) })).toHaveLength(5);
    expect(ekAddressSuggestions(null)).toEqual([]);
    expect(ekAddressSuggestions({ features: [] })).toEqual([]);
  });
  it("söker först efter tre tecken och avvisar för lång sökning", () => {
    expect(ekAddressSearchInput.safeParse({ query: "St" }).success).toBe(false);
    expect(ekAddressSearchInput.parse({ query: " Sve " }).query).toBe("Sve");
    expect(ekAddressSearchInput.safeParse({ query: "a".repeat(201) }).success).toBe(false);
  });
});