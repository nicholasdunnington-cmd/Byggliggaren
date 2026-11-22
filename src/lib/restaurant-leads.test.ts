import { test } from "node:test";
import assert from "node:assert/strict";
import { leadRunMaxItems, buildApifyInput, leadEmailDraft, leadSearchChargeCapUsd, normalizeLeadSearch, placeToLead } from "./restaurant-leads";
import { scanText } from "./brand-risk.server";

const base = { searchTerms: ["restaurang"], location: "Stockholm", maxPerSearch: 40, maxReviews: 2, withEmail: true };

test("ställen med fler recensioner än gränsen sparas inte", () => {
  assert.equal(placeToLead({ placeId: "a", title: "Gamla krogen", reviewsCount: 16 }, 15), null);
  assert.ok(placeToLead({ placeId: "b", title: "Nya krogen", reviewsCount: 15 }, 15));
  assert.ok(placeToLead({ placeId: "c", title: "Utan recensioner" }, 15));
});

test("permanent stängda ställen sparas inte", () => {
  assert.equal(placeToLead({ placeId: "a", title: "Stängd", reviewsCount: 1, permanentlyClosed: true }, 15), null);
});

test("bara giltiga e-postadresser används", () => {
  const lead = placeToLead({ placeId: "a", title: "X", emails: ["Info@Krogen.se", "logo@2x.png", "nope", "info@krogen.se"] }, 15);
  assert.deepEqual(lead?.emails, ["info@krogen.se"]);
  assert.equal(lead?.email, "info@krogen.se");
});

test("sökningen begränsas till Sverige och svenska", () => {
  const input = buildApifyInput(normalizeLeadSearch(base));
  assert.equal(input.countryCode, "se");
  assert.equal(input.language, "sv");
  assert.equal(input.locationQuery, "Stockholm, Sverige");
});

test("för många träffar eller sökord nekas", () => {
  assert.throws(() => normalizeLeadSearch({ ...base, maxPerSearch: 101 }));
  assert.throws(() => normalizeLeadSearch({ ...base, searchTerms: Array.from({ length: 9 }, (_, i) => `ord${i}`) }));
  assert.throws(() => normalizeLeadSearch({ ...base, searchTerms: [" "] }));
});

test("en körning med 100 ställen har kostnadstak 1 USD", () => {
  const big = normalizeLeadSearch({ ...base, searchTerms: Array.from({ length: 8 }, (_, i) => `ord${i}`), maxPerSearch: 100 });
  assert.equal(leadSearchChargeCapUsd(big), 1);
  assert.equal(leadSearchChargeCapUsd(normalizeLeadSearch({ ...base, maxPerSearch: 5 })), 0.5);
});

test("mejlutkastet har rätt pris, avregistrering och inga riskformuleringar", () => {
  const { body } = leadEmailDraft({ name: "Bistro A" });
  assert.match(body, /849 kr\/mån exkl\. moms/);
  assert.match(body, /första månaden är gratis/);
  assert.match(body, /tre verksamhetsställen/);
  assert.match(body, /nej tack/);
  assert.match(body, /schemat/);
  assert.match(body, /byta pass/);
  assert.doesNotMatch(body, /godkänd av Skatteverket/i);
  assert.equal(scanText("restaurangboken" as any, body).filter((f: any) => f.severity === "red").length, 0);
});

test("högst 100 ställen per körning", () => {
  assert.equal(leadRunMaxItems({ searchTerms: ["a", "b", "c"], maxPerSearch: 100 }), 100);
  assert.equal(leadRunMaxItems({ searchTerms: ["a"], maxPerSearch: 40 }), 40);
});

test("bara ställen med färre än 3 recensioner", () => {
  assert.throws(() => normalizeLeadSearch({ ...base, maxReviews: 3 }));
  assert.ok(placeToLead({ placeId: "a", title: "Ny", reviewsCount: 2 }, 2));
  assert.equal(placeToLead({ placeId: "b", title: "Äldre", reviewsCount: 3 }, 2), null);
});
