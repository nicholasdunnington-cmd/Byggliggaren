import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isBounceCandidate, parseBounce } from "./outreach-bounce";

const self = "info@byggliggaren.eu";
/** Samma uppställning som e-postleverantörens verkliga leveransrapporter. */
const report = (fields: string, notice = "<anna@exempel.se> failed: host mx.exempel.se said: 550 5.1.1 User unknown") => [
  "From: Postmaster <postmaster@send.one.com>", `To: ${self}`, "Subject: Undeliverable: Personalliggare hos era kunder",
  'Content-Type: multipart/report; report-type=delivery-status; boundary="b1"', "",
  "This is a multipart message in MIME format.", "--b1", "Content-Description: Delivery Status Notification", "Content-Type: text/plain; charset=UTF-8", "",
  "This is the mail system at host send.one.com.", notice, "", "--b1", "Content-Description: Delivery Status Report", "Content-Type: message/delivery-status", "",
  "Reporting-MTA: dns; send.one.com", "Arrival-Date: Thu, 3 Dec 2026 11:20:01 +0100", "", fields, "",
  "--b1", "Content-Type: message/rfc822", "", `From: "Nicholas, Byggliggaren" <${self}>`, "To: anna@exempel.se", "Subject: Personalliggare hos era kunder", "", "Hej! Svara nej tack om ni inte vill ha fler mejl.", "--b1--",
].join("\r\n");

describe("studsade utskick", () => {
  it("en adress som inte finns stryks, med serverns egen förklaring", () => {
    const b = parseBounce(report("Final-Recipient: rfc822; Anna@Exempel.se\r\nAction: failed\r\nStatus: 5.1.1\r\nRemote-MTA: dns; mx.exempel.se\r\nDiagnostic-Code: smtp; 550 5.1.1 <anna@exempel.se>:\r\n    Recipient address rejected: User unknown"), { self });
    assert.deepEqual(b?.recipients, ["anna@exempel.se"]);
    assert.match(b?.reason ?? "", /^550 5\.1\.1 .*User unknown$/);
  });
  it("en domän som inte finns och ett avvisat mejl räknas också som definitiva", () => {
    assert.deepEqual(parseBounce(report("Final-Recipient: rfc822; anna@exempel.se\r\nAction: failed\r\nStatus: 5.0.0\r\nDiagnostic-Code: x-error; DNS error: Permanent DNS error resolving exempel.se (NXDOMAIN)"), { self })?.recipients, ["anna@exempel.se"]);
    assert.deepEqual(parseBounce(report("Final-Recipient: rfc822; anna@exempel.se\r\nAction: failed\r\nStatus: 5.4.1\r\nDiagnostic-Code: smtp; 550 5.4.1 Recipient address rejected: Access denied."), { self })?.recipients, ["anna@exempel.se"]);
  });
  it("en försening eller ett tillfälligt fel stryker ingen", () => {
    assert.equal(parseBounce(report("Final-Recipient: rfc822; anna@exempel.se\r\nAction: delayed\r\nStatus: 4.4.1\r\nDiagnostic-Code: smtp; 451 4.4.1 Try again later"), { self }), null);
    assert.equal(parseBounce(report("Final-Recipient: rfc822; anna@exempel.se\r\nAction: failed\r\nStatus: 4.2.2\r\nDiagnostic-Code: smtp; 452 4.2.2 Mailbox full"), { self }), null);
    assert.equal(parseBounce(report("Final-Recipient: rfc822; anna@exempel.se\r\nStatus: 4.0.0"), { self }), null);
    assert.equal(parseBounce("From: MAILER-DAEMON@exempel.se\r\nSubject: Warning: message delayed 4 hours\r\n\r\nYour message to anna@exempel.se has not been delivered yet. 550 may follow.", { self, subject: "Warning: message delayed 4 hours" }), null);
  });
  it("flera mottagare i samma rapport: bara de definitiva stryks", () => {
    const b = parseBounce(report("Final-Recipient: rfc822; anna@exempel.se\r\nAction: failed\r\nStatus: 5.1.1\r\n\r\nFinal-Recipient: rfc822; bo@exempel.se\r\nAction: delayed\r\nStatus: 4.4.1"), { self });
    assert.deepEqual(b?.recipients, ["anna@exempel.se"]);
  });
  it("vidarebefordrad adress: även den ursprungliga adressen vi skrev till tas med", () => {
    const b = parseBounce(report("Original-Recipient: rfc822;info@exempel.se\r\nFinal-Recipient: rfc822; anna@annat.se\r\nAction: failed\r\nStatus: 5.1.1"), { self });
    assert.deepEqual(b?.recipients.sort(), ["anna@annat.se", "info@exempel.se"]);
  });
  it("det citerade ursprungsmejlet och vår egen adress stryker ingen", () => {
    const b = parseBounce(report("Final-Recipient: rfc822; anna@exempel.se\r\nAction: failed\r\nStatus: 5.1.1"), { self });
    assert.ok(!b?.recipients.includes(self));
    assert.equal(parseBounce(report("Reporting-UA: x"), { self, subject: "Delayed Mail (still being retried)" }), null);
  });
  it("rapporter utan standardfält läses bara när felet är definitivt", () => {
    assert.deepEqual(parseBounce("From: Mail Delivery System <Mailer-Daemon@exempel.se>\r\nX-Failed-Recipients: anna@exempel.se\r\nSubject: Mail delivery failed\r\n\r\nA message that you sent could not be delivered:\r\n  anna@exempel.se\r\n    Unrouteable address", { self })?.recipients, ["anna@exempel.se"]);
    assert.deepEqual(parseBounce("From: MAILER-DAEMON@exempel.se\r\nSubject: failure notice\r\n\r\nSorry, <anna@exempel.se>: 550 no such user here.", { self })?.recipients, ["anna@exempel.se"]);
    assert.equal(parseBounce("From: MAILER-DAEMON@exempel.se\r\nSubject: failure notice\r\n\r\nYour message to anna@exempel.se is queued.", { self }), null);
  });
  it("bara leveransrapporter läses som studsar", () => {
    assert.equal(isBounceCandidate({ from: "Postmaster <postmaster@send.one.com>" }), true);
    assert.equal(isBounceCandidate({ from: "MAILER-DAEMON@one.com" }), true);
    assert.equal(isBounceCandidate({ from: "x@exempel.se", contentType: 'multipart/report; report-type=delivery-status; boundary="b"' }), true);
    assert.equal(isBounceCandidate({ from: "anna@exempel.se", contentType: "text/plain" }), false);
    assert.equal(isBounceCandidate({ from: "Anna Larsson <anna@exempel.se>" }), false);
  });
});
