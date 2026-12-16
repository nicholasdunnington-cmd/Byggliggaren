import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isRecentScbLead, applyExistingListFilter, aeToRow, formatOrgNr, orgNrLabel, isFollowupDue, mailtoHref, needsGoogleLookup, scbWelcomeEmail } from "./scb-restaurants";

describe("SCB restaurant mapping", () => {
  it("skips workplaces that are no longer active", () => {
    assert.equal(aeToRow({ cfarNr: 1, aeStat: "9" }, new Map()), null);
  });
  it("flags SCB opt-out code 2 as reklamspärr", () => {
    const r = aeToRow({ cfarNr: 1, aeStat: "1", reklamSparrTyp: 2, peOrgNr: "165566778899" }, new Map([["165566778899", "Bella AB"]]));
    assert.equal(r?.ad_blocked, true);
    assert.equal(r?.company_name, "Bella AB");
  });
  it("formats org.nr", () => assert.equal(formatOrgNr("165566778899"), "556677-8899"));
});

describe("utskick till nya restauranger", () => {
  it("uppföljning blir aktuell först efter 7 dagar", () => {
    const now = new Date("2026-11-20T12:00:00Z");
    assert.equal(isFollowupDue({ contacted_at: "2026-11-14T12:00:00Z", followup_sent_at: null, status: "kontaktad" }, now), false);
    assert.equal(isFollowupDue({ contacted_at: "2026-11-13T12:00:00Z", followup_sent_at: null, status: "kontaktad" }, now), true);
    assert.equal(isFollowupDue({ contacted_at: "2026-11-01T12:00:00Z", followup_sent_at: "2026-11-08T12:00:00Z", status: "kontaktad" }, now), false);
  });
  it("Google söks bara för ställen utan e-post och utan spärr", () => {
    const base = { email: null, ad_blocked: false, email_blocked: false, name: "Krogen", company_name: null };
    assert.equal(needsGoogleLookup(base), true);
    assert.equal(needsGoogleLookup({ ...base, email: "a@b.se" }), false);
    assert.equal(needsGoogleLookup({ ...base, ad_blocked: true }), false);
    assert.equal(needsGoogleLookup({ ...base, google_checked_at: "2026-11-15T10:00:00Z" }), false);
  });
  it("mejl 1 erbjuder 30 dagar gratis", () => {
    assert.ok(scbWelcomeEmail({ name: "Krogen", company_name: null, city: "VÄSTERÅS" }).body.includes("30 dagar"));
  });
});

describe("förberett mejl", () => {
  it("behåller styckena som CRLF-radbrytningar i mejllänken", () => {
    const href = mailtoHref("a@b.se", { subject: "Hej", body: "Rad 1\n\nRad 2" });
    assert.ok(href.endsWith("&body=Rad%201%0D%0A%0D%0ARad%202"));
  });
});

it("välkomstmejlet saknar bötesbelopp som triggar spamfilter", async () => {
  const { scbWelcomeEmail } = await import("./scb-restaurants");
  const m = scbWelcomeEmail({ name: "Krog", company_name: null, city: "Borås", invite_token: null });
  assert.ok(!/12 500|kostnadsfritt|•/.test(m.body));
});

describe("org.nr i adminlistor", () => {
  it("personnummer visas som Enskild firma", () => assert.equal(orgNrLabel("198507186750"), "Enskild firma"));
  it("bolagets org.nr visas", () => assert.equal(orgNrLabel("165566778899"), "556677-8899"));
});

import { isOldStart as _isOldStart } from "./scb-restaurants";
it("startdatum äldre än 90 dagar räknas som ej nystartat", () => {
  const now = new Date("2026-11-20T12:00:00Z");
  assert.equal(_isOldStart("2023-10-20", now), true);
  assert.equal(_isOldStart("2026-08-20", now), true);
  assert.equal(_isOldStart("2026-08-25", now), false);
  assert.equal(_isOldStart("2026-11-12", now), false);
  assert.equal(_isOldStart(null, now), false);
});

import { SCB_SNI_CODES as _codes } from "./scb-restaurants";
describe("SCB branches watched", () => {
  it("includes restaurants, mobile restaurants, bars, konditorier and bagerier", () => {
    assert.deepEqual(Object.keys(_codes).sort(), ["10710", "47241", "56110", "56120", "56300"]);
  });
});

import { mailHtml as _mailHtml } from "./scb-restaurants";
import { leadMailtoHref as _leadMailtoHref } from "./restaurant-leads";
describe("mejl som ska se rätt ut i Outlook", () => {
  it("leads-mejlet har CRLF-radbrytningar", () => {
    const href = _leadMailtoHref({ name: "Krogen", email: "a@b.se" });
    assert.ok(href.includes("Hej!%0D%0A%0D%0A"));
    assert.ok(!/[^D]%0A/.test(href.replace(/%0D%0A/g, "")));
  });
  it("kopierad HTML har typsnitt på varje rad", () => {
    const html = _mailHtml("Hej!\n\nRad 2");
    assert.equal((html.match(/<div style="font-family:Arial/g) ?? []).length, 4);
  });
});

import { scbFollowupEmail as _scbFollowup } from "./scb-restaurants";
it("mejl 1 och uppföljningen lyfter fram schemaläggning", () => {
  const r = { name: "Krogen", company_name: null, city: "Borås", invite_token: null };
  assert.match(scbWelcomeEmail(r).body, /schemat/);
  assert.match(_scbFollowup(r).body, /byta pass/);
});

import { leadEmailDraft as _mapsDraft } from "./restaurant-leads";
import { followupEmail as _followupEmail, toLeadItem as _toLeadItem } from "./lead-followups";
it("restaurangmejlen lyfter egenkontrollen som en del av tjänsten", () => {
  const r = { name: "Krogen", company_name: null, city: "Borås", invite_token: null };
  const maps = _toLeadItem("restaurang_maps", { id: "1", name: "Krogen", email: "a@b.se", status: "kontaktad", contacted_at: "2026-11-01T12:00:00Z" });
  for (const m of [scbWelcomeEmail(r), _scbFollowup(r), _mapsDraft({ name: "Krogen" }), _followupEmail(maps)]) {
    assert.match(m.body, /[Ee]genkontroll/);
    assert.match(m.body, /livsmedelsinspektör/);
  }
});

import { scbExistingEmail as _existing, scbExistingFollowupEmail as _existingFollowup } from "./scb-restaurants";
import { originalEmail as _originalEmail, followupEmail as _followup2, toLeadItem as _item2 } from "./lead-followups";
describe("mejl till befintliga restauranger", () => {
  const row = { name: "KROGEN VID ÅN", company_name: "Krogen AB", city: "UPPSALA", invite_token: "0123456789abcdef0123456789abcdef" };
  it("gratulerar inte till en nystart och lovar inget godkännande", () => {
    for (const m of [_existing(row), _existingFollowup(row)]) {
      assert.doesNotMatch(`${m.subject}\n${m.body}`, /grattis|nystart|öppning|uppstart|godkänd/i);
      assert.match(m.body, /Krogen Vid Ån/);
    }
    assert.match(_existing(row).body, /möter Skatteverkets krav/);
  });
  it("har personlig länk, filmen, appen, 30 dagar gratis och nej tack-rad", () => {
    for (const m of [_existing(row), _existingFollowup(row)]) {
      assert.ok(m.body.includes("https://restaurangboken.se/start?t=0123456789abcdef0123456789abcdef"));
      assert.ok(m.body.includes("https://youtu.be/nBSXC58DqVU"));
      assert.ok(m.body.includes("apps.apple.com/se/app/restaurangboken/id6845194628"));
      assert.match(m.body, /testa fritt i 30 dagar/);
      assert.match(m.body, /nej tack/);
    }
  });
  it("listan använder sina egna mejl för första mejl och uppföljning", () => {
    const item = _item2("restaurang_befintlig", { ...row, cfar_nr: 1, status: "kontaktad", contacted_at: "2026-12-01T08:00:00Z" });
    assert.equal(_originalEmail(item).subject, _existing(row).subject);
    assert.equal(_followup2(item).subject, _existingFollowup(row).subject);
  });
});

describe("befintliga restauranger som mejlas för hand", () => {
  const record = () => {
    const calls: string[] = [];
    const q: any = new Proxy({}, { get: (_t, op: string) => (...args: unknown[]) => { calls.push(`${op}:${args.join(",")}`); return q; } });
    return { q, calls };
  };
  const now = new Date("2026-12-15T09:00:00Z");
  it("visar aldrig spärrade, borttagna, adresslösa ställen eller enskilda firmor, oavsett vy", () => {
    for (const view of ["ej_mejlade", "uppfoljning", "mejlade"] as const) {
      const { q, calls } = record();
      applyExistingListFilter(q, view, now);
      for (const must of ["eq:is_baseline,true", "is:dismissed_at,", "eq:ad_blocked,false", "eq:email_blocked,false", "not:email,is,",
        "or:pe_org_nr.is.null,and(pe_org_nr.not.like.19*,pe_org_nr.not.like.20*)"]) assert.ok(calls.includes(must), `${view}: ${must}`);
    }
  });
  it("Ej mejlade är nya ställen utan första mejl", () => {
    const { q, calls } = record();
    applyExistingListFilter(q, "ej_mejlade", now);
    assert.ok(calls.includes("eq:status,ny"));
    assert.ok(calls.includes("is:contacted_at,"));
  });
  it("uppföljning visas först sju dagar efter första mejlet och bara tills den är skickad", () => {
    const { q, calls } = record();
    applyExistingListFilter(q, "uppfoljning", now);
    assert.ok(calls.includes("eq:status,kontaktad"));
    assert.ok(calls.includes("is:followup_sent_at,"));
    assert.ok(calls.includes("lte:contacted_at,2026-12-08T09:00:00.000Z"));
  });
});


describe("nya restauranger senaste veckan", () => {
  const now = new Date("2026-12-16T06:30:00Z");
  it("visar ställen hittade under de senaste sju dagarna inklusive gränsen", () => {
    assert.equal(isRecentScbLead("2026-12-09T06:30:00Z", now), true);
    assert.equal(isRecentScbLead("2026-12-16T06:30:00Z", now), true);
  });
  it("döljer äldre, framtida och ogiltiga datum", () => {
    for (const value of ["2026-12-09T06:29:59Z", "2026-12-16T06:30:01Z", "fel datum"]) {
      assert.equal(isRecentScbLead(value, now), false);
    }
  });
});
