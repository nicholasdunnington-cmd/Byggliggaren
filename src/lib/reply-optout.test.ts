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
  for (const reply of [
    "Hej, inget i vår verksamhet kräver de tjänster ni erbjuder.",
    "Vi har inget behov av detta, tack ändå.",
    "Det finns inga behov av era tjänster hos oss.",
    "Vi saknar behov av den här lösningen.",
    "Vi behöver inte era tjänster.",
    "Era tjänster behövs inte i vår verksamhet. Det är inget för oss.",
    "Det är inte aktuellt för oss.",
    "Ej relevant för vår verksamhet.",
    "Det här är inget för oss.",
    "Vi avböjer erbjudandet.",
    "Vi vill avstå, tack.",
    "Vi använder redan ett system och vill inte byta.",
    "Vi har redan en lösning och behöver inte något nytt.",
    "Fel bransch för oss, vi behöver inte det här.",
    "Vi har inga anställda och behöver inte tjänsten.",
    "Bedriver inte ngn av de verksamheter du anger? Hur har du fått fram mitt bolag?",
    "Vi bedriver inte någon av de verksamheter ni nämner.",
    "Jag bedriver inte den verksamheten.",
    "Bedriver vi inte någon sådan verksamhet. Ni har fel uppgifter.",
    "Vi är inte verksamma inom de branscher ni anger.",
    "Vi arbetar inte inom den branschen.",
    "Fel verksamhet för oss.",
    "Ni har kontaktat fel bransch.",
  ]) {
    it(`stoppar ett indirekt avböjande: ${reply}`, () => {
      assert.ok(declineMatch("SV: Personalliggare", reply));
      assert.ok(declineMatch("Re: Personalliggare", reply.toUpperCase()));
    });
  }
  for (const reply of [
    "Vi har redan ett system. Kan ni integrera med det?",
    "Vi använder redan en lösning men vill veta mer om er.",
    "Vi har inga anställda just nu. Vad kostar det när vi öppnar?",
    "Är detta rätt eller fel bransch för er tjänst?",
    "Vi avstår inte från erbjudandet, ring oss gärna.",
    "Tack! Vi behöver hjälp med schema.",
    "Hur har du fått fram mitt bolag?",
    "Vilka verksamheter passar tjänsten för?",
    "Är det fel verksamhet för oss?",
    "Bedriver ni inte någon verksamhet i Sverige?",
  ]) {
    it(`stoppar inte intresse eller bakgrundsuppgifter: ${reply}`, () => {
      assert.equal(declineMatch("SV: Personalliggare", reply), null);
    });
  }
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
  it("nya avböjanden i ett citerat eller vidarebefordrat mejl spärrar inte avsändaren", () => {
    const old = "Inget i vår verksamhet kräver de tjänster ni erbjuder.";
    assert.equal(declineMatch("SV: Personalliggare", quoted("Kan ni visa hur det fungerar?", old)), null);
    assert.equal(declineMatch("VB: Personalliggare", `Se svar nedan.\n-----Vidarebefordrat meddelande-----\n${old}`), null);
    assert.equal(declineMatch("Re: Personalliggare", quoted("Kan ni visa hur det fungerar?", "Bedriver inte ngn av de verksamheter du anger?")), null);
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
