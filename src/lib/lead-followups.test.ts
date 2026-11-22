import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { followupWithOriginal, isLeadFollowupDue, leadSearchFilter, ORIGINAL_DIVIDER, toLeadItem, type LeadSource } from "./lead-followups";

const now = new Date("2026-11-20T12:00:00Z");
const base = { id: "a1", name: "Takab AB", company_name: "Takab AB", org_nr: "165565030672", email: "info@takab.se", status: "kontaktad", sni: "43412", email_blocked: false, followup_sent_at: null };
const item = (source: LeadSource, extra: Record<string, unknown> = {}) => toLeadItem(source, { ...base, contacted_at: "2026-11-13T12:00:00Z", ...extra });

describe("gemensam uppföljning", () => {
  it("dyker upp först 7 dagar efter första mejlet", () => {
    assert.equal(isLeadFollowupDue(item("entreprenor", { contacted_at: "2026-11-14T12:00:00Z" }), now), false);
    assert.equal(isLeadFollowupDue(item("entreprenor"), now), true);
  });
  it("gäller även bygglov efter 7 dagar", () => {
    const p = toLeadItem("bygglov", { id: "p1", fastighet: "ÖGIR 6", kommun: "Luleå", title: "Bygglov för lager", owner_name: "Fastighets AB", email: "a@b.se", status: "kontaktad", contacted_at: "2026-11-13T12:00:00Z", followed_up_at: null });
    assert.equal(isLeadFollowupDue(p, now), true);
  });
  it("visas inte när uppföljning redan skickats, vid spärr eller annan status", () => {
    assert.equal(isLeadFollowupDue(item("entreprenor", { followup_sent_at: "2026-11-19T12:00:00Z" }), now), false);
    assert.equal(isLeadFollowupDue(item("entreprenor", { email_blocked: true }), now), false);
    assert.equal(isLeadFollowupDue(item("entreprenor", { status: "nej_tack" }), now), false);
    assert.equal(isLeadFollowupDue(item("entreprenor", { email: null }), now), false);
  });
  it("företagssöken följs inte upp här", () => {
    assert.equal(isLeadFollowupDue(toLeadItem("foretag", { id: "c", company_name: "X", email: "x@y.se", status: "kontaktad", last_emailed_at: "2026-09-01T00:00:00Z" }), now), false);
  });
  it("ursprungsmejlet ligger längst ner, efter uppföljningen", () => {
    const m = followupWithOriginal(item("redovisning"));
    const cut = m.body.indexOf(ORIGINAL_DIVIDER);
    assert.ok(cut > 0 && m.body.startsWith(m.followup));
    assert.ok(m.body.slice(cut).includes(`Ämne: ${m.original.subject}`));
    assert.ok(m.body.slice(cut).includes("> Hej!"));
  });
  it("ingen gratismånad i uppföljning till bygg, konsulter, byråer och entreprenörer", () => {
    for (const s of ["entreprenor", "konsult", "redovisning"] as LeadSource[]) {
      assert.doesNotMatch(followupWithOriginal(item(s, { role: "ka" })).followup, /gratis|kostnadsfri/i, s);
    }
  });
  it("visar aldrig personnummer för enskild firma", () => {
    assert.equal(item("entreprenor", { org_nr: "198001011234" }).orgLabel, "Enskild firma");
  });
  it("söktexten kan inte bryta sökfrågan", () => {
    assert.equal(leadSearchFilter("entreprenor", "a"), null);
    const f = leadSearchFilter("entreprenor", "Tak,ab),or(")!;
    assert.doesNotMatch(f.replace(/ilike/g, ""), /[()]/);
    assert.equal(f.split(",").length, 4);
  });
});

import { followupHtml as _followupHtml } from "./lead-followups";
it("kopierad uppföljning har typsnitt på varje rad så Outlook inte byter till Times", () => {
  const html = _followupHtml(item("entreprenor"));
  assert.ok(!html.includes("<div>"));
  assert.ok(html.includes('<div style="font-family:Arial'));
});
