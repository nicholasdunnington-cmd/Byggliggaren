import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { companyNameFromLookup, interpretRegistry, registrySummary, toPeOrgNr } from "./company-registry";

describe("editable company name autofill", () => {
  const lookup = { currentName: "J", registeredName: "Exempelbygg AB", autoFilledName: null, replaceSavedName: true, manuallyEdited: false };
  it("automatically fills the registered name after entering an org.nr in the edit form", () => {
    assert.equal(companyNameFromLookup(lookup), "Exempelbygg AB");
  });
  it("keeps a user's name edit even when the lookup completes later", () => {
    assert.equal(companyNameFromLookup({ ...lookup, currentName: "Mitt eget företagsnamn", manuallyEdited: true }), "Mitt eget företagsnamn");
  });
  it("fills an empty company name in the existing new-company form", () => {
    assert.equal(companyNameFromLookup({ ...lookup, currentName: "", replaceSavedName: false }), "Exempelbygg AB");
  });
  it("preserves saved or prefilled custom names until the org.nr is edited", () => {
    assert.equal(companyNameFromLookup({ ...lookup, currentName: "Mitt eget företagsnamn", replaceSavedName: false }), "Mitt eget företagsnamn");
  });
});

describe("toPeOrgNr", () => {
  it("prefixes Swedish organisation numbers with 16", () => {
    assert.equal(toPeOrgNr("559573-1869"), "165595731869");
  });
  it("rejects numbers with a wrong check digit", () => {
    assert.equal(toPeOrgNr("559573-1868"), null);
  });
  it("cannot look up foreign registration numbers", () => {
    assert.equal(toPeOrgNr("DE123456789"), null);
  });
});

describe("interpretRegistry", () => {
  it("flags a company deregistered for F-skatt", () => {
    const r = interpretRegistry({ fSkattStat: "9", ftgStat: "1", bolStat: "0", arbGivStat: "1", momsStat: "1" });
    assert.equal(r.status, "warning");
    assert.ok(r.warnings.includes("Avregistrerat för F-skatt"));
  });
  it("flags bankruptcy", () => {
    assert.ok(interpretRegistry({ fSkattStat: "1", ftgStat: "1", bolStat: "20" }).warnings.includes("Konkurs inledd"));
  });
  it("flags a company that is no longer active", () => {
    assert.equal(interpretRegistry({ fSkattStat: "1", ftgStat: "9", bolStat: "0" }).status, "warning");
  });
  it("has no warnings for an active F-skatt company in normal state", () => {
    const r = interpretRegistry({ fSkattStat: "1", ftgStat: "1", bolStat: "0", arbGivStat: "1", momsStat: "1" });
    assert.equal(r.status, "clear");
    assert.deepEqual(r.warnings, []);
  });
  it("never words a clear check as an approval", () => {
    assert.doesNotMatch(registrySummary({ status: "clear", warnings: [] }).text, /godkän|OK|grönt/i);
  });
});
