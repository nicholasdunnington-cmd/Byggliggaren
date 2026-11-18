import { test } from "node:test";
import assert from "node:assert/strict";
import {
  classifyPermit, isJuridiskPerson, isLargeContractor, maxQueriesWithin, permitEmail, permitFollowUpEmail,
  permitStartUrl, PERMIT_KOMMUNER, sameCompany, followUpDate,
} from "./permit-leads";

const T = "0123456789abcdef0123456789abcdef";
test("alla 290 kommuner ingår, utan dubbletter", () => {
  assert.equal(PERMIT_KOMMUNER.length, 290);
  assert.equal(new Set(PERMIT_KOMMUNER.map((k) => k.code)).size, 290);
});
test("Upplands-Bro söks på kommunens riktiga webbplats", () => assert.equal(PERMIT_KOMMUNER.find((k) => k.code === "0139")?.domain, "upplands-bro.se"));
test("Håbo och Habo läses från var sin sida i bygglovsregistret", () => {
  assert.equal(PERMIT_KOMMUNER.find((k) => k.code === "0305")?.slug, "habo-1");
  assert.equal(PERMIT_KOMMUNER.find((k) => k.code === "0643")?.slug, "habo");
  assert.equal(new Set(PERMIT_KOMMUNER.map((k) => k.slug)).size, 290);
});
test("Habo söks på kommunens riktiga webbplats", () => assert.equal(PERMIT_KOMMUNER.find((k) => k.code === "0643")?.domain, "habokommun.se"));
test("Ängelholm söks på kommunens riktiga webbplats", () => assert.equal(PERMIT_KOMMUNER.find((k) => k.code === "1292")?.domain, "engelholm.se"));
test("ursprungliga projekttyper och spärrar behålls", () => {
  assert.equal(classifyPermit("Bygglov för nybyggnad av flerbostadshus och komplementbyggnad"), "flerbostadshus");
  assert.equal(classifyPermit("Nybyggnad av lagerbyggnad"), "lager");
  assert.equal(classifyPermit("Tillbyggnad av industribyggnad"), "industri");
  assert.equal(classifyPermit("Nybyggnad av verkstadsbyggnad"), "verkstad");
  assert.equal(classifyPermit("Ändrad användning från kontor till 12 lägenheter"), "lagenheter");
  assert.equal(classifyPermit("Bygglov för nybyggnad av enbostadshus"), null);
  assert.equal(classifyPermit("Bygglov för nybyggnad av transformatorstation"), null);
  assert.equal(classifyPermit("Tidsbegränsat bygglov för nybyggnad av lager"), null);
  assert.equal(classifyPermit("Tillbyggnad av flerbostadshus"), null);
});
test("kontor och företagshus räknas", () => {
  for (const type of ["kontorshus", "kontorsfastighet", "företagshus", "företagscenter"]) {
    assert.equal(classifyPermit(`Nybyggnad av ${type}`), "kontor");
  }
});
test("handel och kommersiella lokaler räknas", () => {
  for (const type of ["handelsbyggnad", "butik", "varuhus", "restaurangbyggnad", "snabbmatsrestaurang", "kommersiella lokaler"]) {
    assert.equal(classifyPermit(`Tillbyggnad av ${type}`), "handel");
  }
});
test("skola vård och omsorg räknas", () => {
  for (const type of ["förskola", "skola", "äldreboende", "vård- och omsorgsboende", "LSS-boende", "vårdcentral"]) {
    assert.equal(classifyPermit(`Nybyggnad av ${type}`), "samhall");
  }
});
test("hotell och besöksnäring räknas", () => {
  for (const type of ["hotellbyggnad", "konferensanläggning", "vandrarhem"]) {
    assert.equal(classifyPermit(`Nybyggnad av ${type}`), "hotell");
  }
});
test("idrott och träningsanläggningar räknas", () => {
  for (const type of ["idrottshall", "träningscenter", "gym", "padelhall", "rackethall", "ridhus"]) {
    assert.equal(classifyPermit(`Nybyggnad av ${type}`), "idrott");
  }
});
test("radhus parhus och grupphus kräver projektform", () => {
  for (const type of ["14 radhus", "2 parhus", "gruppbyggda småhus", "gruppbyggda enbostadshus", "radhusprojekt", "12 villor"]) {
    assert.equal(classifyPermit(`Nybyggnad av ${type}`), "grupphus");
  }
  for (const type of ["radhus", "1 radhus", "ett parhus", "villa", "enbostadshus"]) {
    assert.equal(classifyPermit(`Nybyggnad av ${type}`), null);
  }
  assert.equal(classifyPermit("Tillbyggnad av 14 radhus"), null);
});
test("nya kategorier släpper inte igenom smååtgärder eller tillfälliga lov", () => {
  assert.equal(classifyPermit("Skylt på kontorshus"), null);
  assert.equal(classifyPermit("Nybyggnad av skylt vid hotell"), null);
  assert.equal(classifyPermit("Tidsbegränsat bygglov för nybyggnad av skola"), null);
  assert.equal(classifyPermit("Fasadändring av butik"), null);
});
test("privatpersoner och enskilda firmor sorteras bort", () => {
  assert.equal(isJuridiskPerson("556677-8899"), true);
  assert.equal(isJuridiskPerson("198001011234"), false);
  assert.equal(isJuridiskPerson("8001011234"), false);
});
test("stora entreprenörer sorteras bort", () => {
  assert.equal(isLargeContractor("Peab Bostad AB"), true);
  assert.equal(isLargeContractor("JM AB"), true);
  assert.equal(isLargeContractor("Fastighets AB Kåbo", 3), false);
  assert.equal(isLargeContractor("Okänt AB", 9), true);
});
test("org.nr godtas bara när bolagsnamnet stämmer", () => {
  assert.equal(sameCompany("KÅBO FASTIGHETER AB", "Kåbo Fastigheter"), true);
  assert.equal(sameCompany("Kåbo Fastigheter AB", "Hemsö AB"), false);
});
test("maxkostnaden begränsar antalet sökningar", () => {
  assert.equal(maxQueriesWithin(0.4, 80), 0);
  assert.equal(maxQueriesWithin(1, 80), 80);
  assert.equal(maxQueriesWithin(0.5, 80), 80);
  assert.equal(maxQueriesWithin(0.6, 200), 100);
});
test("uppföljning efter 60 dagar", () => assert.equal(followUpDate(new Date("2026-11-18T10:00:00Z")), "2027-01-17"));
test("mejlet är en checklista utan erbjudande", () => {
  const m = permitEmail({ fastighet: "KÅBO 95:1", kommun: "Uppsala", title: "Bygglov för nybyggnad av flerbostadshus", owner_name: "FASTIGHETS AB KÅBO", invite_token: T });
  assert.match(m.subject, /Kåbo 95:1/);
  assert.match(m.body, /299 kr\/mån exkl\. moms/);
  assert.match(m.body, /förfrågningsunderlaget/);
  assert.ok(m.body.includes(permitStartUrl(T)));
  assert.doesNotMatch(m.body, /gratis|kostnadsfri|rabatt|godkänd av Skatteverket|ID06/i);
  assert.doesNotMatch(permitFollowUpEmail({ fastighet: "KÅBO 95:1", kommun: "Uppsala", title: "", owner_name: null, invite_token: T }).body, /gratis|kostnadsfri/i);
});
