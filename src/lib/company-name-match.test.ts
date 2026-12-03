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

import { leadIdentityNames, sharedAddressConflict } from "./company-name-match";

test("en adress som delas med ett orelaterat företag stoppar utskicket", () => {
  assert.equal(sharedAddressConflict(["Visby Redovisningstjänst AB"], "hej@assistina.se", [["Assistina Redovisning AB"]], "Visby"), "Assistina Redovisning AB");
  assert.equal(sharedAddressConflict(["Addito Finans AB"], "startaforetag@fortnox.se", [["Tereli AB"]], null), "Tereli AB");
});

test("adressens rätta ägare, kontor i samma kedja och ensamma adresser går igenom", () => {
  assert.equal(sharedAddressConflict(["Assistina Redovisning AB"], "hej@assistina.se", [["Visby Redovisningstjänst AB"]], "Visby"), null);
  assert.equal(sharedAddressConflict(["Contrado Göteborg AB"], "info@contrado.se", [["Contrado AB"], ["Contrado Mariefred AB"]], "Göteborg"), null);
  assert.equal(sharedAddressConflict(["Revisionsbyrån Andersson & Co i Bromölla AB"], "pernilla@andco.se", [["Revisionsbyrån Andersson & Co i Karlshamn AB"]], "Bromölla"), null);
  assert.equal(sharedAddressConflict(["Siffror AB"], "info@siffror.se", [], null), null);
});

test("ett leads namn hämtas från ägare, bolag och arbetsställe", () => {
  assert.deepEqual(leadIdentityNames({ owner_name: "Bygg AB", name: " Kv. Eken 1 ", company_name: null }), ["Bygg AB", "Kv. Eken 1"]);
});
