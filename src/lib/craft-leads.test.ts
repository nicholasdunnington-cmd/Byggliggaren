import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { EK_FILM_URL, EK_TRIAL_URL, craftEmail, craftFollowupEmail, isCraftCompanySizeAllowed } from "./craft-leads";
import { addSwedishWorkdays, followupHtml, isLeadFollowupDue, leadMailHtml, toLeadItem } from "./lead-followups";
import { EK_OUTREACH_DAILY_MAX, firstMailSkipReason, followupSkipReason, groupDailyMax, outreachGroupOf, pendingByDateFor, planDays, senderKeyFor } from "./outreach-schedule";
import { tagLeadLinks } from "./warm-leads";

const raw = { id: "a", name: "Exempel Bygg AB", org_nr: "165560000001", email: "info@example.se", status: "ny", contacted_at: null, dismissed_at: null, email_blocked: false };

describe("Entreprenadkolls utskick till små hantverksbolag", () => {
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
  it("eget konto och egen kvot på 100 per vardag som inte tar plats från andra listor", () => {
    assert.equal(senderKeyFor("hantverkare"), "entreprenadkoll");
    assert.equal(outreachGroupOf("hantverkare"), "entreprenadkoll");
    assert.equal(outreachGroupOf("entreprenor"), "ovriga");
    assert.equal(EK_OUTREACH_DAILY_MAX, 100);
    assert.equal(groupDailyMax("entreprenadkoll", 400), 100);
    assert.equal(groupDailyMax("ovriga", 400), 400);
    const pending = [{ source: "entreprenor", send_date: "2027-01-11" }, { source: "hantverkare", send_date: "2027-01-11" }];
    assert.deepEqual(pendingByDateFor(pending, "entreprenadkoll"), { "2027-01-11": 1 });
    // Lördag vald som första dag: hantverkarlistan börjar ändå på måndagen.
    const days = planDays("2027-01-09", 100, {}, new Date("2027-01-08T10:00:00Z"), true);
    assert.equal(days[0]?.date, "2027-01-11");
  });
});
