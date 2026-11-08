import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertConstructionEditorialAllowed, isConstructionEditorialAllowed } from "./construction-editorial-policy";

describe("Byggliggarens redaktionella spärr", () => {
  it("spärrar Infobric och användarens stavning Infobrick", () => {
    for (const name of ["Infobric", "Infobrick", "INFOBRICK", "Info bric", "Info-briC", "Infobrik"]) {
      assert.equal(isConstructionEditorialAllowed("byggliggaren", { title: `${name} personalliggare` }), false);
    }
  });
  it("spärrar andra kända konkurrenter i alla publicerade fält", () => {
    for (const name of ["SmartDok", "Personalkollen", "Nuba", "Chronox", "Fieldly", "Bygglet", "Timekeeper", "e-liggare.se"]) {
      for (const field of ["title", "excerpt", "content", "faq", "keywords", "slug", "keyword"]) {
        assert.equal(isConstructionEditorialAllowed("byggliggaren", { [field]: [name] }), false);
      }
    }
  });
  it("spärrar namn i länkar, HTML och osynliga tecken", () => {
    for (const value of ["https://%69nfobric.se", "Info\u200bbric", "Info&#98;ric", "<b>Infobric</b>"]) {
      assert.equal(isConstructionEditorialAllowed("byggliggaren", value), false);
    }
  });
  it("spärrar leverantörsjämförelser och obestyrkta rankningar även utan namn", () => {
    for (const value of ["Jämför personalliggare", "Prisjämförelse", "Vi är billigast", "Konkurrenter kräver installation", "Bästa personalliggaren", "Kortbaserade system kostar ofta 1 000 kr"]) {
      assert.throws(() => assertConstructionEditorialAllowed("byggliggaren", value));
    }
  });
  it("behåller egna funktioner, integrerade tjänster och faktisk timjämförelse", () => {
    assert.equal(isConstructionEditorialAllowed("byggliggaren", "Byggliggaren: QR-kod, 299 kr/mån. Fortnox, Bokio, Stripe, ID06. Jämför schemalagd tid med arbetad tid. Elektronisk personalliggare, e-liggare, verkstad."), true);
  });
  it("spärrar ID06 som säljargument i nytt innehåll", () => {
    for (const value of ["Personalliggare utan ID06", "Slipp ID06-kort", "ID06-tvång på bygget", "Ett alternativ till ID06", "ID06 är onödigt dyrt"]) {
      assert.throws(() => assertConstructionEditorialAllowed("byggliggaren", { title: value }));
    }
  });
  it("tillåter sakliga ID06-förklaringar och andra sajter", () => {
    assert.doesNotThrow(() => assertConstructionEditorialAllowed("byggliggaren", "ID06 är ett identifieringssystem i byggbranschen. Personalliggare utan kortläsare."));
    assert.doesNotThrow(() => assertConstructionEditorialAllowed("personalloggen", "utan ID06"));
  });
  it("ändrar aldrig Pizzaregistret eller Restaurangboken", () => {
    for (const site of ["pizza", "personalloggen"]) assert.equal(isConstructionEditorialAllowed(site, "Infobric, Nuba. Jämför personalliggare. Billigast."), true);
  });
});
import { test } from "node:test";
import { isNewConstructionContentAllowed as allowNew } from "./construction-editorial-policy";
test("blocks incorrect ID06 claims", () => {
  assert.equal(allowNew("byggliggaren", "Byggliggaren ersätter ID06-kort."), false);
  assert.equal(allowNew("byggliggaren", "Varför QR-kod slår ID06"), false);
  assert.equal(allowNew("byggliggaren", "Vi är ID06-partner."), false);
  assert.equal(allowNew("byggliggaren", "ID06 krånglar ofta."), false);
});
test("allows factual ID06 statements", () => {
  assert.equal(allowNew("byggliggaren", "ID06 är ett separat legitimations- och behörighetssystem som administreras av ID06 AB."), true);
});
test("allows saying Byggliggaren does not replace ID06", () => {
  assert.equal(allowNew("byggliggaren", "Byggliggaren ersätter inte ID06."), true);
});
