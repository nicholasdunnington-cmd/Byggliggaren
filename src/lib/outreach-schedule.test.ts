import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  OUTREACH_RUN_LIMIT, contactedPatch, fillDays, firstMailSkipReason, followupPatch, followupSkipReason, interleave, isRedDay, isWeekend, planDays, OUTREACH_PLAN_DAYS_AHEAD, applyFirstMailFilter, isWithinSendWindow, nextSendDate, outreachDailyLimit, sendWindow, spreadSlots,
  stockholmTimeToUtc, senderKeyFor,
} from "./outreach-schedule";
import { buildMimeMessage, dotStuff, encodeDisplayName, encodeHeaderWord } from "./mime-message";
import PostalMime from "postal-mime";

const lead = { status: "ny", email: "info@exempel.se", contacted_at: null, dismissed_at: null, email_blocked: false };

describe("schemalagda utskick", () => {
  it("mejlen går bara mellan 07 och 16 svensk tid, sommar som vinter", () => {
    assert.equal(stockholmTimeToUtc("2026-12-03", 7).toISOString(), "2026-12-03T06:00:00.000Z");
    assert.equal(stockholmTimeToUtc("2026-07-01", 16).toISOString(), "2026-07-01T14:00:00.000Z");
    assert.equal(isWithinSendWindow(new Date("2026-12-03T05:59:00Z")), false);
    assert.equal(isWithinSendWindow(new Date("2026-12-03T06:00:00Z")), true);
    assert.equal(isWithinSendWindow(new Date("2026-12-03T14:59:00Z")), true);
    assert.equal(isWithinSendWindow(new Date("2026-12-03T15:00:00Z")), false);
  });
  it("planerade tider sprids jämnt över hela fönstret", () => {
    const w = sendWindow("2026-12-03", new Date("2026-12-02T19:00:00Z"));
    assert.ok(w);
    const slots = spreadSlots(90, w.start, w.end);
    assert.equal(slots.length, 90);
    assert.ok(slots[0]! >= w.start && slots[89]! < w.end);
    assert.equal(slots[1]!.getTime() - slots[0]!.getTime(), 6 * 60000);
  });
  it("dagstaket ryms inom leverantörens gräns på 25 mejl per fem minuter", () => {
    assert.ok(2 * OUTREACH_RUN_LIMIT < 25);
  });
  it("förvald sänddag är nästa dag, eller måndag efter en fredag", () => {
    assert.equal(nextSendDate(new Date("2026-12-02T19:00:00Z")), "2026-12-03");
    assert.equal(nextSendDate(new Date("2026-12-04T10:00:00Z")), "2026-12-07");
  });
  it("en dag som passerat 16 eller ligger bakåt i tiden kan inte planeras", () => {
    assert.equal(sendWindow("2026-12-02", new Date("2026-12-02T15:30:00Z")), null);
    assert.equal(sendWindow("2026-12-01", new Date("2026-12-02T08:00:00Z")), null);
    const rest = sendWindow("2026-12-02", new Date("2026-12-02T10:00:00Z"));
    assert.equal(rest?.start.toISOString(), "2026-12-02T10:00:00.000Z");
  });
  it("kontaktade, borttagna, spärrade och leads utan e-post får aldrig mejlet", () => {
    assert.equal(firstMailSkipReason("entreprenor", lead), null);
    assert.ok(firstMailSkipReason("entreprenor", { ...lead, contacted_at: "2026-12-01T08:00:00Z" }));
    assert.ok(firstMailSkipReason("entreprenor", { ...lead, status: "nej_tack" }));
    assert.ok(firstMailSkipReason("entreprenor", { ...lead, dismissed_at: "2026-12-01T08:00:00Z" }));
    assert.ok(firstMailSkipReason("entreprenor", { ...lead, email_blocked: true }));
    assert.ok(firstMailSkipReason("entreprenor", { ...lead, email: "saknas" }));
    assert.ok(firstMailSkipReason("entreprenor", null));
    // Enskild firma (personnummer som org.nr) kräver samtycke; aktiebolag, handelsbolag och föreningar får mejl.
    assert.ok(firstMailSkipReason("redovisning", { ...lead, org_nr: "196212124371" }));
    assert.ok(firstMailSkipReason("redovisning", { ...lead, org_nr: "621212-4371" }));
    assert.equal(firstMailSkipReason("redovisning", { ...lead, org_nr: "165596113315" }), null);
    assert.equal(firstMailSkipReason("konsult", { ...lead, org_nr: "169697820216" }), null);
    assert.equal(firstMailSkipReason("konsult", { ...lead, org_nr: "167176004641" }), null);
    assert.equal(firstMailSkipReason("redovisning", { ...lead, org_nr: "559573-1869" }), null);
    assert.ok(firstMailSkipReason("bygglov", { ...lead, stage: "soker" }));
    assert.equal(firstMailSkipReason("bygglov", { ...lead, stage: "klar" }), null);
  });
  it("skickat mejl sparas som listans egen Mejl 1-knapp", () => {
    const now = new Date("2026-12-03T08:00:00Z");
    assert.deepEqual(contactedPatch("entreprenor", now), { status: "kontaktad", contacted_at: now.toISOString() });
    assert.ok(contactedPatch("bygglov", now).follow_up_at);
  });
  it("listorna turas om när dagstaket nås", () => {
    assert.deepEqual(interleave([["a1", "a2", "a3", "a4"], ["b1"]], 4), ["a1", "b1", "a2", "a3"]);
    assert.deepEqual(interleave([[], ["b1"]], 10), ["b1"]);
  });
  it("fler mejl än dagstaket går vidare till kommande vardagar, aldrig helg", () => {
    const now = new Date("2026-12-02T19:00:00Z"); // onsdag kväll
    const days = planDays("2026-12-03", 400, {}, now);
    const placed = fillDays(Array.from({ length: 950 }, (_, i) => i), days);
    const count = (d: string) => placed.filter((p) => p.date === d).length;
    assert.equal(count("2026-12-03"), 400); // torsdag
    assert.equal(count("2026-12-04"), 400); // fredag
    assert.equal(count("2026-12-05") + count("2026-12-06"), 0); // helg
    assert.equal(count("2026-12-07"), 150); // måndag
    assert.equal(placed.length, 950);
    for (const p of placed) assert.ok(isWithinSendWindow(p.at), p.at.toISOString());
  });
  it("redan planerade mejl räknas av dagens tak och fulla dagar hoppas över", () => {
    const now = new Date("2026-12-02T19:00:00Z");
    const days = planDays("2026-12-03", 400, { "2026-12-03": 400, "2026-12-04": 300 }, now);
    assert.deepEqual(days.slice(0, 2).map((d) => [d.date, d.room]), [["2026-12-04", 100], ["2026-12-07", 400]]);
    assert.equal(fillDays(Array.from({ length: 50 }), days).every((p) => p.date === "2026-12-04"), true);
  });
  it("uppföljningar har separat kvot 150 och förstamejlen behåller 400", () => {
    assert.equal(outreachDailyLimit("forsta"), 400);
    assert.equal(outreachDailyLimit("uppfoljning"), 150);
    assert.notEqual(outreachDailyLimit("forsta"), outreachDailyLimit("uppfoljning"));
  });
  it("uppföljning skickas först efter exakt sju dagar och bara en gång", () => {
    const contacted = { ...lead, status: "kontaktad", contacted_at: "2026-11-26T08:00:00Z", followup_sent_at: null, org_nr: "559573-1869" };
    assert.equal(followupSkipReason("entreprenor", contacted, new Date("2026-12-03T07:59:59Z")), "Det har inte gått sju dagar sedan första mejlet");
    assert.equal(followupSkipReason("entreprenor", contacted, new Date("2026-12-03T08:00:00Z")), null);
    assert.equal(followupSkipReason("entreprenor", { ...contacted, followup_sent_at: "2026-12-03T09:00:00Z" }, new Date("2026-12-04T08:00:00Z")), "Uppföljning redan skickad");
  });
  it("nej tack, borttagna, registrerade och enskilda firmor får ingen automatisk uppföljning", () => {
    const contacted = { ...lead, status: "kontaktad", contacted_at: "2026-11-20T08:00:00Z", followup_sent_at: null, org_nr: "559573-1869" };
    const now = new Date("2026-12-03T08:00:00Z");
    assert.equal(followupSkipReason("entreprenor", { ...contacted, status: "nej_tack" }, now), "Status ändrad till Nej tack");
    assert.equal(followupSkipReason("entreprenor", { ...contacted, status: "registrerad" }, now), "Status ändrad till Registrerad");
    assert.equal(followupSkipReason("entreprenor", { ...contacted, dismissed_at: "2026-12-01" }, now), "Borttaget ur listan");
    assert.equal(followupSkipReason("entreprenor", { ...contacted, org_nr: "196212124371" }, now), "Enskild firma – kräver samtycke");
  });
  it("uppföljningen stämplas i listans egen kolumn först efter sändning", () => {
    const now = new Date("2026-12-03T08:00:00Z");
    assert.deepEqual(followupPatch("entreprenor", now), { followup_sent_at: now.toISOString() });
    assert.deepEqual(followupPatch("bygglov", now), { followed_up_at: now.toISOString() });
  });
  it("helger är inte vardagar för uppföljningar", () => {
    assert.equal(isWeekend("2026-12-05"), true);
    assert.equal(isWeekend("2026-12-06"), true);
    assert.equal(isWeekend("2026-12-07"), false);
  });
  it("restauranglistorna använder Restaurangbokens avsändare, övriga Byggliggarens", () => {
    assert.equal(senderKeyFor("restaurang"), "restaurangboken");
    assert.equal(senderKeyFor("restaurang_maps"), "restaurangboken");
    assert.equal(senderKeyFor("entreprenor"), "byggliggaren");
    assert.equal(senderKeyFor("redovisning"), "byggliggaren");
  });
});

describe("röda dagar och sex veckors planering", () => {
  it("helgdagar samt midsommar-, jul- och nyårsafton är spärrade, vanliga vardagar är det inte", () => {
    for (const d of ["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-31", "2027-01-01", "2027-01-06", "2027-03-26", "2027-03-29", "2027-05-06", "2027-06-25"]) assert.equal(isRedDay(d), true, d);
    for (const d of ["2026-12-23", "2026-12-28", "2027-01-04", "2027-01-05"]) assert.equal(isRedDay(d), false, d);
  });
  it("mejl som inte ryms före jul går till första helgfria vardagen efteråt", () => {
    const now = new Date("2026-12-21T19:00:00Z"); // måndag kväll
    const placed = fillDays(Array.from({ length: 900 }, (_, i) => i), planDays("2026-12-22", 400, {}, now));
    const count = (d: string) => placed.filter((p) => p.date === d).length;
    assert.equal(count("2026-12-22"), 400);
    assert.equal(count("2026-12-23"), 400);
    assert.equal(count("2026-12-24") + count("2026-12-25") + count("2026-12-26") + count("2026-12-27"), 0);
    assert.equal(count("2026-12-28"), 100);
    assert.equal(placed.some((p) => isRedDay(p.date)), false);
  });
  it("en röd dag vald som sänddag flyttas fram, och förvald sänddag hoppar över röda dagar", () => {
    const now = new Date("2026-12-22T19:00:00Z");
    assert.equal(planDays("2026-12-24", 400, {}, now)[0]?.date, "2026-12-28");
    assert.equal(nextSendDate(new Date("2026-12-23T10:00:00Z")), "2026-12-28");
    assert.equal(nextSendDate(new Date("2026-12-30T10:00:00Z")), "2027-01-04");
  });
  it("planeringen räcker sex veckor framåt och aldrig längre", () => {
    assert.equal(OUTREACH_PLAN_DAYS_AHEAD, 42);
    const now = new Date("2026-12-14T19:00:00Z");
    const days = planDays("2026-12-15", 100, {}, now);
    assert.equal(days.at(-1)?.date, "2027-01-25");
    assert.equal(days.length, 25); // 30 vardagar minus julafton, juldagen, nyårsafton, nyårsdagen och trettondagen
    assert.equal(sendWindow("2027-01-26", now), null);
    assert.equal(fillDays(Array.from({ length: 5000 }), days).length, 2500);
  });
  it("nya och befintliga restauranger delar register men aldrig mottagare", () => {
    const calls = (source: "restaurang" | "restaurang_befintlig") => {
      const seen: unknown[][] = [];
      const q: any = { eq: (...a: unknown[]) => (seen.push(a), q), is: () => q, not: () => q };
      applyFirstMailFilter(q, source);
      return seen;
    };
    assert.deepEqual(calls("restaurang").find((c) => c[0] === "is_baseline"), ["is_baseline", false]);
    assert.deepEqual(calls("restaurang_befintlig").find((c) => c[0] === "is_baseline"), ["is_baseline", true]);
    const row = { status: "ny", email: "info@exempel.se", contacted_at: null, dismissed_at: null, email_blocked: false, ad_blocked: false, pe_org_nr: "165560000000" };
    assert.equal(firstMailSkipReason("restaurang_befintlig", { ...row, is_baseline: true }), null);
    assert.equal(firstMailSkipReason("restaurang_befintlig", { ...row, is_baseline: false }), "Hör till en annan lista");
    assert.equal(firstMailSkipReason("restaurang", { ...row, is_baseline: true }), "Hör till en annan lista");
    assert.equal(firstMailSkipReason("restaurang", { ...row, is_baseline: false }), null);
    assert.equal(senderKeyFor("restaurang_befintlig"), "restaurangboken");
  });
});

describe("e-postmeddelandet", () => {
  const raw = buildMimeMessage({
    fromName: "Nicholas, Byggliggaren", fromEmail: "info@byggliggaren.com", to: "info@exempel.se",
    subject: "Personalliggare för era tak- och plåtjobb på Västkusten – en kort fråga till er",
    text: "Hej!\n.punkt först\nÅäö", html: "<div>Hej</div>", messageId: "abc@byggliggaren.com", date: new Date("2026-12-03T06:00:00Z"), boundary: "=_b",
  });
  it("kommatecknet i Nicholas, Byggliggaren ger exakt en avsändare", async () => {
    assert.equal(raw.split("\r\n")[0], 'From: "Nicholas, Byggliggaren" <info@byggliggaren.com>');
    const parsed = await PostalMime.parse(raw);
    assert.equal(parsed.from?.name, "Nicholas, Byggliggaren");
    assert.equal(parsed.from?.address, "info@byggliggaren.com");
  });
  it("citattecken och bakstreck i visningsnamnet skyddas", () => {
    assert.equal(encodeDisplayName('Nicholas "N" \\ Byggliggaren'), '"Nicholas \\"N\\" \\\\ Byggliggaren"');
    assert.equal(encodeDisplayName("Nicholas\r\nBcc: annan@example.se"), '"Nicholas Bcc: annan@example.se"');
  });
  it("svenska visningsnamn behåller RFC 2047-kodning", () => {
    assert.equal(encodeDisplayName("Nicholas, Restaurangboken – Sverige"), encodeHeaderWord("Nicholas, Restaurangboken – Sverige"));
  });
  it("svenska tecken i ämnesraden kodas och rubrikrader hålls korta", () => {
    assert.match(raw, /^Subject: =\?UTF-8\?B\?/m);
    for (const line of raw.split("\r\n")) assert.ok(line.length <= 78, line);
    const decoded = [...encodeHeaderWord("Åäö – test").matchAll(/=\?UTF-8\?B\?([^?]+)\?=/g)].map((m) => Buffer.from(m[1]!, "base64").toString("utf8")).join("");
    assert.equal(decoded, "Åäö – test");
  });
  it("radbrytningar i ämne eller adress kan inte skjuta in egna rubriker", () => {
    assert.ok(!encodeHeaderWord("Hej\r\nBcc: x@y.se").includes("\n"));
  });
  it("har både text- och HTML-del samt en avregistreringsrubrik", () => {
    assert.match(raw, /Content-Type: text\/plain; charset=UTF-8/);
    assert.match(raw, /Content-Type: text\/html; charset=UTF-8/);
    assert.match(raw, /List-Unsubscribe: <mailto:info@byggliggaren\.com\?subject=Nej%20tack>/);
    assert.equal(dotStuff("a\r\n.b"), "a\r\n..b");
  });
});
