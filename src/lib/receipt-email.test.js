import { describe, expect, test } from "bun:test";
import { stripeBillingEmail } from "./receipt-email";

describe("Fakturaadress hos betalningsleverantören", () => {
  test("vald kvittoadress används", () => expect(stripeBillingEmail(" ekonomi@firman.se ", "agare@firman.se")).toBe("ekonomi@firman.se"));
  test("tomt fält går tillbaka till inloggningsadressen", () => expect(stripeBillingEmail("  ", "agare@firman.se")).toBe("agare@firman.se"));
  test("ingen kvittoadress ger inloggningsadressen", () => expect(stripeBillingEmail(null, "agare@firman.se")).toBe("agare@firman.se"));
  test("saknas båda ändras ingenting", () => expect(stripeBillingEmail(null, null)).toBe(null));
});
