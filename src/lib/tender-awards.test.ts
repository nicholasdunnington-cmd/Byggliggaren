import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cleanTenderTitle, isConstructionWork, isTenderAllowed, tenderEmail, tenderStartUrl } from "./tender-awards";

describe("tilldelade upphandlingar", () => {
  it("kontrakt över 15 Mkr sorteras bort", () => {
    assert.equal(isTenderAllowed({ value: 15_000_001, texts: ["Skola"] }), false);
    assert.equal(isTenderAllowed({ value: 15_000_000, texts: ["Skola"] }), true);
  });
  it("upphandlingar med ID06-krav sorteras bort", () => {
    assert.equal(isTenderAllowed({ value: 3_000_000, texts: ["Krav på ID06-kort"] }), false);
    assert.equal(isTenderAllowed({ value: 3_000_000, texts: ["krav på id 06"] }), false);
    assert.equal(isTenderAllowed({ value: null, texts: ["Stambyte"] }), true);
  });
  it("titeln blir projektnamnet och mejlet nämner inga gratismånader", () => {
    assert.equal(cleanTenderTitle("Sverige – Reparation och renovering – ROT renoveringar"), "ROT renoveringar");
    assert.ok(!/gratis|kostnadsfri/i.test(tenderEmail({ title: "X", name: "Y AB" }).body));
  });
  it("konsultuppdrag och annat än byggentreprenader sorteras bort", () => {
    assert.equal(isConstructionWork({ title: "Tekniska konsulter: landskapsarkitekt", nature: ["works"], mainCpv: ["45000000"] }), false);
    assert.equal(isConstructionWork({ title: "Byggledning bro", nature: ["works"], mainCpv: ["45000000"] }), false);
    assert.equal(isConstructionWork({ title: "Lås, låstjänster", nature: ["services"], mainCpv: ["50700000"] }), false);
    assert.equal(isConstructionWork({ title: "Dörrpartier", nature: ["supplies"], mainCpv: ["44221200"] }), false);
    assert.equal(isConstructionWork({ title: "Maskiner med förare", nature: ["works"], mainCpv: ["45500000"] }), false);
    assert.equal(isConstructionWork({ title: "Nybyggnation Liljan skola", nature: ["works"], mainCpv: ["45214200"] }), true);
    assert.equal(isTenderAllowed({ value: 2_000_000, texts: ["x"], title: "Utredning dagvatten", nature: ["works"], mainCpv: ["45000000"] }), false);
  });
  it("mejlet har en personlig startlänk", () => {
    const token = "0123456789abcdef0123456789abcdef";
    assert.equal(tenderStartUrl(token), `https://byggliggaren.com/upphandling-start?t=${token}`);
    assert.ok(tenderEmail({ title: "X", name: "Y AB", invite_token: token }).body.includes(`upphandling-start?t=${token}`));
    assert.equal(tenderStartUrl("ogiltig"), "https://byggliggaren.com/personalliggare-bygg");
  });
});
