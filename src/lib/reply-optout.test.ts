import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DECLINED_STATUS, declineMatch, isReplyCandidate, ownReplyText } from "./reply-optout";
import { OUTREACH_SOURCE_KEYS } from "./outreach-schedule";
import { LEAD_SOURCES, originalEmail, toLeadItem } from "./lead-followups";

const quoted = (own: string, original: string) => `${own}\n\nDen 3 dec. 2026 kl. 08:12 skrev Nicholas, Byggliggaren <info@byggliggaren.eu>:\n\n${original.split("\n").map((l) => `> ${l}`).join("\n")}`;

describe("nej tack-svar", () => {
  for (const reply of ["nej tack", "Nej tack", "Nej Tack", "NEJ TACK", "nEj TaCk"]) {
    it(`känner igen ${reply} oavsett stora och små bokstäver`, () => {
      assert.equal(declineMatch("SV: Personalliggare", `${reply}!\n\nMvh Anna`), reply);
      assert.equal(declineMatch(`SV: ${reply}`, ""), reply);
      assert.equal(isReplyCandidate({ self: "info@byggliggaren.eu", from: "anna@exempel.se", subject: reply }), true);
    });
  }
  it("ett nej tack i svaret känns igen", () => {
    assert.equal(declineMatch("SV: Personalliggare för era takjobb", "Nej tack!\n\nMvh Anna"), "Nej tack");
    assert.ok(declineMatch("Re: Hej", "Hej, vi är inte intresserade.\nHälsningar"));
    assert.ok(declineMatch("Re: Hej", "Vänligen ta bort oss från er lista."));
    assert.ok(declineMatch("Nej tack", ""));
    assert.ok(declineMatch("SV: Nej tack", ""));
  });
  it("ett intresserat svar eller en fråga räknas inte som nej", () => {
    assert.equal(declineMatch("SV: Personalliggare", "Hej! Låter intressant, ring mig gärna i morgon.\nTack!"), null);
    assert.equal(declineMatch("SV: Personalliggare", "Vad kostar det för tre projekt?"), null);
  });
  it("uppmaningen att svara nej tack i vårt eget citerade mejl räknas aldrig", () => {
    for (const source of OUTREACH_SOURCE_KEYS) {
      const mail = originalEmail(toLeadItem(source, { name: "Exempel AB", company_name: "Exempel AB", email: "info@exempel.se", city: "Umeå", fastighet: "Exempel 1:2", kommun: "Umeå", title: "Nybyggnad", buyer: "Umeå kommun" }));
      assert.match(mail.body, /nej tack/i, source);
      assert.equal(declineMatch(`SV: ${mail.subject}`, quoted("Hej! Det låter bra, hör av dig på måndag.", mail.body)), null, source);
      // Även när mejlprogrammet citerar utan ">" och utan igenkänd rubrikrad.
      assert.equal(declineMatch(`SV: ${mail.subject}`, `Tack, vi återkommer.\n\n${mail.body}`), null, source);
      assert.ok(declineMatch(`SV: ${mail.subject}`, quoted("Nej tack.", mail.body)), source);
    }
  });
  it("bara svarets egen text läses", () => {
    assert.equal(ownReplyText("Hej!\n> gammalt\nMvh\n-----Original Message-----\nFrån: x"), "Hej!\nMvh");
  });
  it("frånvaromeddelanden, studsar och egna mejl läses inte", () => {
    const base = { self: "info@byggliggaren.eu", from: "anna@exempel.se", subject: "SV: Personalliggare" };
    assert.equal(isReplyCandidate(base), true);
    assert.equal(isReplyCandidate({ ...base, subject: "Nej tack" }), true);
    assert.equal(isReplyCandidate({ ...base, subject: "Faktura 123" }), false);
    assert.equal(isReplyCandidate({ ...base, subject: "Faktura 123", inReplyTo: "<a@b>" }), true);
    assert.equal(isReplyCandidate({ ...base, autoSubmitted: "auto-replied" }), false);
    assert.equal(isReplyCandidate({ ...base, subject: "Automatic reply: Personalliggare" }), false);
    assert.equal(isReplyCandidate({ ...base, from: "MAILER-DAEMON@one.com" }), false);
    assert.equal(isReplyCandidate({ ...base, from: "Info@Byggliggaren.eu" }), false);
  });
  it("varje lista har en status för nej tack som tar bort leadet ur uppföljningen", () => {
    for (const source of OUTREACH_SOURCE_KEYS) {
      assert.ok(DECLINED_STATUS[source], source);
      assert.notEqual(DECLINED_STATUS[source], "kontaktad");
      assert.ok(LEAD_SOURCES[source].followupCol);
    }
  });
});
