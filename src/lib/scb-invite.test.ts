import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { invitePrefill, parseStoredPrefill } from "./scb-invite";
import { scbFollowupEmail, scbStartUrl, scbWelcomeEmail, stuckStage } from "./scb-restaurants";

const TOKEN = "0123456789abcdef0123456789abcdef";

describe("personlig startlänk", () => {
  it("mejl 1 och uppföljningen länkar till ställets egen startsida", () => {
    const r = { name: "Krogen", company_name: "Krogen AB", city: "BORÅS", invite_token: TOKEN };
    assert.ok(scbWelcomeEmail(r).body.includes(`https://restaurangboken.se/start?t=${TOKEN}`));
    assert.ok(scbFollowupEmail(r).body.includes(`https://restaurangboken.se/start?t=${TOKEN}`));
  });
  it("utan giltig kod används den vanliga adressen", () => {
    assert.equal(scbStartUrl(null), "https://restaurangboken.se");
    assert.equal(scbStartUrl("abc"), "https://restaurangboken.se");
  });
  it("förifyller namn, adress, ort, bolag och org.nr", () => {
    const p = invitePrefill(TOKEN, { name: "Pizzeria Bella", company_name: "Bella AB", street: "Storgatan 12", post_nr: "50330", city: "BORÅS", pe_org_nr: "165566778899", email: null });
    assert.deepEqual([p.name, p.address, p.city, p.company, p.orgNr], ["Pizzeria Bella", "Storgatan 12", "Borås", "Bella AB", "556677-8899"]);
  });
  it("versaler från SCB blir läsbara, AB behålls", () => {
    const p = invitePrefill(TOKEN, { name: "FRISTADS RESTURANG", company_name: "KROGEN I SPÅNGA AB", street: "CERVINS VÄG 15", post_nr: null, city: "SPÅNGA", pe_org_nr: null, email: null });
    assert.deepEqual([p.name, p.company, p.address], ["Fristads Resturang", "Krogen I Spånga AB", "Cervins Väg 15"]);
  });
  it("sparade uppgifter gäller i 30 dagar", () => {
    const now = Date.UTC(2026, 10, 30);
    const raw = (days: number) => JSON.stringify({ token: TOKEN, name: "Krogen", address: "", city: "", company: "", orgNr: "", savedAt: now - days * 86400000 });
    assert.equal(parseStoredPrefill(raw(29), now)?.name, "Krogen");
    assert.equal(parseStoredPrefill(raw(31), now), null);
    assert.equal(parseStoredPrefill('{"token":"x"}', now), null);
  });
});


describe("stuckStage", () => {
  const now = new Date("2026-11-16T12:00:00Z");
  const h = (n: number) => new Date(now.getTime() - n * 3600000).toISOString();
  it("flags stalled visitors after two hours by last step", () => {
    assert.equal(stuckStage({ invite_opened_at: h(3) }, now), "sidan");
    assert.equal(stuckStage({ invite_opened_at: h(1) }, now), null);
    assert.equal(stuckStage({ invite_opened_at: h(5), signup_started_at: h(3) }, now), "inloggning");
    assert.equal(stuckStage({ invite_opened_at: h(5), signup_started_at: h(4), signed_in_at: h(2) }, now), "sparande");
    assert.equal(stuckStage({ invite_opened_at: h(5), registered_at: h(4) }, now), null);
  });
});

describe("personnummer visas aldrig i förifyllning", () => {
  it("enskild firma (personnummer) ger tomt org.nr", () => {
    const p = invitePrefill(TOKEN, { name: "Abdi, Kerevan", company_name: "Abdi, Kerevan", street: "Kåserigatan 3", post_nr: null, city: "HISINGS BACKA", pe_org_nr: "198507186750", email: null });
    assert.equal(p.orgNr, "");
  });
  it("tiosiffrigt personnummer ger också tomt org.nr", () => {
    const p = invitePrefill(TOKEN, { name: "X", company_name: null, street: null, post_nr: null, city: null, pe_org_nr: "850718-6750", email: null });
    assert.equal(p.orgNr, "");
  });
  it("aktiebolagets org.nr fylls fortfarande i", () => {
    const p = invitePrefill(TOKEN, { name: "X", company_name: null, street: null, post_nr: null, city: null, pe_org_nr: "165591234567", email: null });
    assert.equal(p.orgNr, "559123-4567");
  });
  it("redan sparad länk med personnummer rensas när den läses", () => {
    const now = Date.UTC(2026, 10, 19);
    const raw = JSON.stringify({ token: TOKEN, name: "Abdi", address: "", city: "", company: "", orgNr: "850718-6750", savedAt: now });
    assert.equal(parseStoredPrefill(raw, now)?.orgNr, "");
  });
});
