import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { MAIL_SENDER_CHANGED_AT, mailSenderPerson, withMailSender } from "./mail-sender-person";
import { FOLLOWUP_SOURCE_KEYS, followupHtml, followupWithOriginal, originalEmail, toLeadItem } from "./lead-followups";
import { scbFollowupEmail } from "./scb-restaurants";
import { permitFollowUpEmail } from "./permit-leads";
import { workshopReminderSender } from "./mail-sender-person.server";

describe("Thomas i nya mejl, Nicholas i befintliga konversationer", () => {
  it("nya förstamejl använder Thomas oavsett tidigare planeringsdatum", () => {
    assert.equal(mailSenderPerson(null), "Thomas");
    for (const source of FOLLOWUP_SOURCE_KEYS) {
      const m = originalEmail(toLeadItem(source, { id: "test", cfar_nr: 1, name: "Test AB", fastighet: "Test 1:1", kommun: "Test", title: "Testjobb", role: "ka", company_name: "Test AB", contacted_at: null }));
      assert.match(m.body, /\nThomas(?:\n|,)/, source);
      assert.doesNotMatch(m.body, /\nNicholas(?:\n|,)/, source);
    }
  });
  it("redan skickade mejl behåller Nicholas även i citerat original och HTML", () => {
    for (const source of FOLLOWUP_SOURCE_KEYS) {
      const item = toLeadItem(source, { id: "test", cfar_nr: 1, name: "Test AB", fastighet: "Test 1:1", kommun: "Test", title: "Testjobb", role: "ka", company_name: "Test AB", contacted_at: MAIL_SENDER_CHANGED_AT });
      const m = followupWithOriginal(item);
      assert.match(m.followup, /\nNicholas(?:\n|,)/, source);
      assert.match(m.original.body, /\nNicholas(?:\n|,)/, source);
      assert.doesNotMatch(m.body, /\bThomas\b/, source);
      assert.doesNotMatch(followupHtml(item), /\bThomas\b/, source);
    }
  });
  it("nya Thomas-mejl följs upp av Thomas även om första mejlet går samma dag", () => {
    for (const source of FOLLOWUP_SOURCE_KEYS) {
      const item = toLeadItem(source, { id: "test", cfar_nr: 1, name: "Test AB", fastighet: "Test 1:1", kommun: "Test", title: "Testjobb", role: "ka", company_name: "Test AB", contacted_at: "2026-12-29T14:09:00Z" });
      const m = followupWithOriginal(item);
      assert.match(m.followup, /\nThomas(?:\n|,)/, source);
      assert.match(m.original.body, /\nThomas(?:\n|,)/, source);
      assert.doesNotMatch(m.body, /\bNicholas\b/, source);
    }
  });
  it("manuella restaurang- och bygglovsuppföljningar behåller historiskt namn", () => {
    for (const contacted_at of ["2026-12-28T12:00:00Z", "2026-12-30T12:00:00Z"]) {
      const name = mailSenderPerson(contacted_at);
      const restaurant = scbFollowupEmail({ name: "Test AB", company_name: null, city: null, contacted_at });
      const permit = permitFollowUpEmail({ fastighet: "Test 1:1", kommun: "Test", title: "Testjobb", owner_name: null, contacted_at });
      assert.ok(restaurant.body.includes(`\n${name}\n`));
      assert.ok(permit.body.includes(`\n${name}, Byggliggaren`));
    }
  });
  it("byter bara signaturen och presentationen, aldrig mottagaren eller mejladressen", () => {
    assert.equal(withMailSender({ body: "Hej Nicholas!\nTill Nicholas AB\nJag heter Nicholas och hjälper er.\nNicholas, Byggliggaren\nnicholas@example.se" }).body,
      "Hej Nicholas!\nTill Nicholas AB\nJag heter Thomas och hjälper er.\nThomas, Byggliggaren\nnicholas@example.se");
    assert.equal(mailSenderPerson("unknown"), "Nicholas");
  });
  it("separata verkstadspåminnelser väljer ursprungsmejlets avsändare och stoppas vid läsfel", async () => {
    const fakeDb = (created_at: string | null, error: unknown = null) => {
      const query: any = { maybeSingle: async () => ({ data: created_at ? { created_at } : null, error }) };
      for (const method of ["select", "eq", "ilike", "in", "order", "limit"]) query[method] = () => query;
      return { from: () => query };
    };
    assert.equal(await workshopReminderSender(fakeDb("2026-12-28T12:00:00Z"), "info@example.se"), "Nicholas");
    assert.equal(await workshopReminderSender(fakeDb("2026-12-30T12:00:00Z"), "info@example.se"), "Thomas");
    assert.equal(await workshopReminderSender(fakeDb(null), "info@example.se"), "Nicholas");
    await assert.rejects(workshopReminderSender(fakeDb(null, { message: "failed" }), "info@example.se"));
  });
});