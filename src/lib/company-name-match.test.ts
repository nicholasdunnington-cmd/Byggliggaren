import { test } from "node:test";
import assert from "node:assert/strict";
import { anyCompanyNameMatches, companyNameMatches } from "./company-name-match";

test("en annan byrå på samma adress godkänns aldrig", () => {
  assert.equal(companyNameMatches("Visby Redovisningstjänst AB", "Assistina Redovisning AB", "Visby"), false);
  assert.equal(companyNameMatches("Visby Redovisningstjänst AB", "Visby Redovisning AB", "Visby"), false);
  assert.equal(companyNameMatches("BIG Ekonomitjänst AB", "Sunne Ekonomitjänst", "Sunne"), false);
  assert.equal(companyNameMatches("Redovisningstjänst i Jokkmokk AB", "Berglund Ekonomi & Utveckling AB", "Jokkmokk"), false);
  assert.equal(companyNameMatches("Gothia Revision AB", "Gothia Redovisning AB", "Göteborg"), false);
});

test("samma företag godkänns trots bolagsform, versaler och tillägg", () => {
  assert.equal(companyNameMatches("Borevision I Sverige Aktiebolag", "BoRevision i Sverige AB", "Stockholm"), true);
  assert.equal(companyNameMatches("Avanta AB", "Avanta Ekonomitjänster AB, Uppsala", "Uppsala"), true);
  assert.equal(companyNameMatches("Eden & Co Redovisning AB", "Eden & Co AB", "Malmö"), true);
  assert.equal(companyNameMatches("Skövde Redovisningsbyrå AB", "Skövde Redovisningsbyrå AB", "Skövde"), true);
  assert.equal(companyNameMatches("Amelitas Redovisning AB", "Redovisningsbyrå i Haninge - Amelitas Redovisning AB", "Haninge"), true);
});

test("adressträffar, ortsnamn och tomma namn godkänns inte", () => {
  assert.equal(companyNameMatches("AW Redovisning Hamra AB", "Burgsvik", "Burgsvik"), false);
  assert.equal(companyNameMatches("Visby Redovisningstjänst AB", "Visby", "Visby"), false);
  assert.equal(companyNameMatches("Siffror AB", null, "Visby"), false);
  assert.equal(companyNameMatches("", "Siffror AB", null), false);
});

test("ett ställe godkänns via arbetsställets eller bolagets namn", () => {
  assert.equal(anyCompanyNameMatches(["Pizzeria Napoli", "Napoli Mat AB"], "Napoli Mat", "Lund"), true);
  assert.equal(anyCompanyNameMatches(["Pizzeria Napoli", "Napoli Mat AB"], "Pizzeria Roma", "Lund"), false);
});
