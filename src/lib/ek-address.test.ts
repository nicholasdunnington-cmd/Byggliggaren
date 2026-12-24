import { describe, expect, it } from "vitest";
import { ekAddressParts, ekAddressWithNumber, ekAddressSearchInput, ekAddressSuggestions, ekPostcode } from "./ek-address";

const address = (properties: Record<string, unknown>) => ({ properties: { countrycode: "SE", street: "Sveavägen", housenumber: "10", city: "Stockholm", ...properties } });
describe("Adressförslag för Entreprenadkoll", () => {
  it("kompletterar gatval med husnummer och behåller postnummer och ort", () => {
    expect(ekAddressWithNumber("Storgatan, 903 26 Umeå", "11 B")).toBe("Storgatan 11 B, 903 26 Umeå");
  });
  it("byter nummer utan att dubblera det och kan rensa det", () => {
    expect(ekAddressParts("Källmossvägen 11, 138 36 Älta")).toEqual({ street: "Källmossvägen", number: "11", place: "138 36 Älta" });
    expect(ekAddressWithNumber("Källmossvägen 11, 138 36 Älta", "12A")).toBe("Källmossvägen 12A, 138 36 Älta");
    expect(ekAddressWithNumber("Källmossvägen 11, 138 36 Älta", "")).toBe("Källmossvägen, 138 36 Älta");
  });
  it("fyller en faktisk gata, nummer och ort utan ROT-uppgifter", () => {
    expect(ekAddressSuggestions({ features: [address({})] })).toEqual([{ address: "Sveavägen 10, Stockholm", street: "Sveavägen 10", locality: "Stockholm", place: "Stockholm" }]);
  });
  it("fyller hela adressen med postnummer och ort när ett förslag väljs", () => {
    expect(ekAddressSuggestions({ features: [address({ street: "Källmossvägen", housenumber: "11", city: "Älta", postcode: "13836" })] })[0])
      .toEqual({ address: "Källmossvägen 11, 138 36 Älta", street: "Källmossvägen 11", locality: "Älta", place: "138 36 Älta" });
    expect(ekPostcode("138 36")).toBe("138 36");
    expect(ekPostcode("1383")).toBe("");
    expect(ekPostcode(undefined)).toBe("");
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