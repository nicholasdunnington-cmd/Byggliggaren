import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { EK_FILM_URL, EK_TRIAL_URL, craftEmail, craftFollowupEmail, isCraftCompanySizeAllowed, nextCraftVariant, craftInboxReady, craftVariant, CRAFT_VARIANT_DAILY_MAX } from "./craft-leads";
import { addSwedishWorkdays, followupHtml, isLeadFollowupDue, leadMailHtml, toLeadItem } from "./lead-followups";
import { DECLINED_STATUS, declineMatch } from "./reply-optout";
import { EK_OUTREACH_DAILY_MAX, OUTREACH_SOURCE_KEYS, firstMailSkipReason, followupSkipReason, groupDailyMax, outreachGroupOf, pendingByDateFor, planDays, senderKeyFor } from "./outreach-schedule";
import { tagLeadLinks } from "./warm-leads";

const raw = { id: "a", name: "Exempel Bygg AB", org_nr: "165560000001", email: "info@example.se", status: "ny", contacted_at: null, dismissed_at: null, email_blocked: false };

describe("Entreprenadkolls utskick till små hantverksbolag", () => {
  it("utskick väntar om nej tack-svar inte kunnat kontrolleras", () => {
    assert.equal(craftInboxReady(undefined), false); assert.equal(craftInboxReady({ ok: false }), false);
    assert.equal(craftInboxReady({ ok: true, pending: true }), false); assert.equal(craftInboxReady({ ok: true, pending: false }), true);
  });
  it("120 bokningar fördelas 60 A och 60 B, även över flera batcher", () => {
    let a = 0; let b = 0;
    for (let i = 0; i < 120; i++) { const v = nextCraftVariant(a, b); if (v === "A") a++; else b++; }
    assert.equal(a, 60); assert.equal(b, 60); assert.equal(CRAFT_VARIANT_DAILY_MAX, 60);
    assert.equal(nextCraftVariant(20, 18), "B");
    assert.equal(groupDailyMax("entreprenadkoll", 100), 120);
  });
  it("B behålls i både text och HTML när förstamejlet citeras", () => {
    const item = toLeadItem("hantverkare", { ...raw, status: "kontaktad", contacted_at: "2027-01-11T08:00:00Z", outreach_variant: "B" });
    const html = followupHtml(item);
    assert.ok(html.includes(craftEmail(raw, "B").subject));
    assert.ok(!html.includes(craftEmail(raw, "A").subject));
    assert.equal(craftVariant("B"), "B"); assert.equal(craftVariant("annat"), null);
  });
  it("A och B har samma provvillkor och film", () => {
    for (const variant of ["A", "B"] as const) {
      const mail = craftEmail(raw, variant);
      assert.ok(mail.body.includes(EK_FILM_URL)); assert.ok(mail.body.includes(EK_TRIAL_URL));
      assert.match(mail.body, /329 kr\/mån exkl. moms per person/); assert.match(mail.body, /nej tack/);
    }
  });
  it("bara bolag i SCB:s klass 1–4 anställda tas med", () => {
    assert.equal(isCraftCompanySizeAllowed("2"), true);
    for (const cls of ["1", "3", null, ""]) assert.equal(isCraftCompanySizeAllowed(cls), false);
  });
  it("enskilda firmor får aldrig utskicket", () => {
    assert.equal(firstMailSkipReason("hantverkare", raw), null);
    assert.equal(firstMailSkipReason("hantverkare", { ...raw, org_nr: "196212124371" }), "Enskild firma – kräver samtycke");
  });
  it("första mejlet har film, 30 dagar gratis utan kort och en väg att tacka nej, utan andra varumärken", () => {
    const m = craftEmail(raw);
    assert.ok(m.body.includes(EK_FILM_URL) && m.body.includes(EK_TRIAL_URL));
    assert.match(m.body, /gratis i 30 dagar, helt utan kortuppgifter/);
    assert.match(m.body, /nej tack/);
    assert.match(m.body, /Valverick AB/);
    assert.doesNotMatch(m.body, /Byggliggaren|Restaurangboken|byggliggaren\.com|Skatteverket/i);
    const html = leadMailHtml(m.body);
    assert.ok(html.includes(`href="${EK_FILM_URL}"`) && html.includes("Se filmen om Entreprenadkoll"));
  });
  it("uppföljningen upprepar provmånaden och citerar ursprungsmejlet", () => {
    const item = toLeadItem("hantverkare", { ...raw, status: "kontaktad", contacted_at: "2027-01-11T08:00:00Z" });
    assert.ok(craftFollowupEmail(raw, "den 11 januari").body.includes(EK_TRIAL_URL));
    assert.ok(followupHtml(item).includes(EK_FILM_URL));
  });
  it("länkarna märks så att ett besök kan kopplas till rätt bolag, med filmankaret kvar", () => {
    const ref = "11111111-1111-4111-8111-111111111111";
    assert.ok(tagLeadLinks(EK_FILM_URL, ref).endsWith(`/?m=${ref}#film`));
  });
  it("uppföljningen går sju vardagar efter första mejlet, röda dagar räknas inte", () => {
    assert.equal(addSwedishWorkdays("2027-01-11", 7), "2027-01-20");
    // Nyårsafton, nyårsdagen och trettondagen (onsdag 6 januari 2027) hoppas över.
    assert.equal(addSwedishWorkdays("2026-12-30", 7), "2027-01-13");
    const contacted = { ...raw, status: "kontaktad", contacted_at: "2027-01-11T08:00:00Z", followup_sent_at: null };
    assert.equal(isLeadFollowupDue(toLeadItem("hantverkare", contacted), new Date("2027-01-19T12:00:00Z")), false);
    assert.equal(followupSkipReason("hantverkare", contacted, new Date("2027-01-19T12:00:00Z")), "Det har inte gått sju vardagar sedan första mejlet");
    assert.equal(followupSkipReason("hantverkare", contacted, new Date("2027-01-20T07:00:00Z")), null);
  });
  it("svar med nej tack läses i Entreprenadkolls inkorg och stoppar uppföljningen, liksom för övriga listor", () => {
    // Inkorgsläsningen går igenom alla utskickslistor; hantverkarlistan är en av dem och får listans nej-status.
    assert.ok(OUTREACH_SOURCE_KEYS.includes("hantverkare"));
    assert.equal(DECLINED_STATUS.hantverkare, "nej_tack");
    assert.equal(declineMatch("Sv: Enklare vardag för hantverkare", "Hej,\nvi är inte intresserade.\n\nDen 11 jan 2027 kl. 08:00 skrev Nicholas:\n> Vill ni inte ha fler mejl räcker det att svara nej tack."), "inte intresserade");
    const declined = { ...raw, status: "nej_tack", contacted_at: "2027-01-11T08:00:00Z", followup_sent_at: null };
    assert.equal(followupSkipReason("hantverkare", declined, new Date("2027-01-20T07:00:00Z")), "Status ändrad till Nej tack");
  });
  it("den som skapat konto får varken första mejlet eller uppföljningen", () => {
    assert.equal(firstMailSkipReason("hantverkare", { ...raw, status: "registrerad" }), "Status ändrad till Registrerad");
    const registered = { ...raw, status: "registrerad", contacted_at: "2027-01-11T08:00:00Z", followup_sent_at: null };
    assert.equal(followupSkipReason("hantverkare", registered, new Date("2027-01-20T07:00:00Z")), "Status ändrad till Registrerad");
  });
  it("eget konto och egen kvot på 120 per vardag som inte tar plats från andra listor", () => {
    assert.equal(senderKeyFor("hantverkare"), "entreprenadkoll");
    assert.equal(outreachGroupOf("hantverkare"), "entreprenadkoll");
    assert.equal(outreachGroupOf("entreprenor"), "ovriga");
    assert.equal(EK_OUTREACH_DAILY_MAX, 120);
    assert.equal(groupDailyMax("entreprenadkoll", 400), 120);
    assert.equal(groupDailyMax("ovriga", 400), 400);
    const pending = [{ source: "entreprenor", send_date: "2027-01-11" }, { source: "hantverkare", send_date: "2027-01-11" }];
    assert.deepEqual(pendingByDateFor(pending, "entreprenadkoll"), { "2027-01-11": 1 });
    // Lördag vald som första dag: hantverkarlistan börjar ändå på måndagen.
    const days = planDays("2027-01-09", 100, {}, new Date("2027-01-08T10:00:00Z"), true);
    assert.equal(days[0]?.date, "2027-01-11");
  });
});
