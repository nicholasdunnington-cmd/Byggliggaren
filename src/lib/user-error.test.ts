import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { userErrorMessage } from "./user-error";

describe("userErrorMessage", () => {
  it("translates the database constraint error shown when creating a business", () => {
    const msg = userErrorMessage({ message: 'new row for relation "companies" violates check constraint "companies_type_check"' });
    assert.equal(msg, "Några uppgifter kunde inte sparas. Kontrollera fälten och försök igen.");
  });
  it("tells the user how long to wait before requesting a new login link", () => {
    assert.equal(userErrorMessage("For security purposes, you can only request this after 42 seconds."), "Vänta 42 sekunder innan du begär en ny inloggningslänk.");
  });
  it("explains lost connection in Swedish", () => {
    assert.equal(userErrorMessage(new TypeError("Failed to fetch")), "Ingen kontakt med servern. Kontrollera internetanslutningen och försök igen.");
  });
  it("keeps the Swedish prefix and translates only the technical tail", () => {
    assert.equal(
      userErrorMessage('Kunde inte skapa alla arbetsställen: duplicate key value violates unique constraint "x"'),
      "Kunde inte skapa alla arbetsställen. Uppgiften finns redan registrerad.",
    );
  });
  it("passes through Swedish messages written by the app", () => {
    assert.equal(userErrorMessage("Passet är redan erbjudet"), "Passet är redan erbjudet");
  });
  it("replaces unknown English technical errors with a general Swedish message", () => {
    assert.match(userErrorMessage("Unexpected internal server error"), /^Något gick fel/);
  });
});
