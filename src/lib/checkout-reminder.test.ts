import { describe, expect, it } from "vitest";
import { LANGUAGES } from "./checkin-i18n";
import {
  REMINDER_TEXT, defaultReminderTime, isPushEndpoint, isReminderTime, reminderDue, reminderTimeFor, stillCheckedIn,
} from "./checkout-reminder";

const now = new Date("2026-12-03T16:00:00Z");
const ago = (h: number) => new Date(now.getTime() - h * 3600_000).toISOString();

describe("påminnelse om utcheckning", () => {
  it("går bara till den som fortfarande står som incheckad", () => {
    const rows = [
      { id: "a1", employee_id: "anna", type: "in", ts: ago(8) },
      { id: "b1", employee_id: "bo", type: "in", ts: ago(8) },
      { id: "b2", employee_id: "bo", type: "out", ts: ago(1) },
      { id: "c1", employee_id: "cia", type: "out", ts: ago(9) },
      { id: "c2", employee_id: "cia", type: "in", ts: ago(7) },
    ];
    expect(stillCheckedIn(rows, now).map((r) => r.employee_id).sort()).toEqual(["anna", "cia"]);
    expect(stillCheckedIn(rows, now).find((r) => r.employee_id === "cia")?.id).toBe("c2");
  });

  it("påminner inte den som nyss checkat in eller har ett gammalt pass kvar", () => {
    const rows = [
      { id: "n", employee_id: "ny", type: "in", ts: ago(0.5) },
      { id: "g", employee_id: "gammal", type: "in", ts: ago(30) },
      { id: "k", employee_id: "kvar", type: "in", ts: ago(3) },
    ];
    expect(stillCheckedIn(rows, now).map((r) => r.employee_id)).toEqual(["kvar"]);
  });

  it("går ut vid projektets valda tid och inte resten av dygnet", () => {
    expect(reminderDue("17:00", 16 * 60 + 45)).toBe(false);
    expect(reminderDue("17:00", 17 * 60)).toBe(true);
    expect(reminderDue("17:00", 17 * 60 + 30)).toBe(true);
    expect(reminderDue("17:00", 17 * 60 + 45)).toBe(false);
    expect(reminderDue("23:45", 10)).toBe(true);
    expect(reminderDue("23:45", 9 * 60)).toBe(false);
  });

  it("har 17:00 som standard på bygget och 23:00 på restaurangen, och projektets egen tid går före", () => {
    expect(defaultReminderTime("byggliggaren")).toBe("17:00");
    expect(defaultReminderTime("personalloggen")).toBe("23:00");
    expect(reminderTimeFor({ site_brand: "byggliggaren", checkout_reminder_time: null })).toBe("17:00");
    expect(reminderTimeFor({ site_brand: "byggliggaren", checkout_reminder_time: "15:30" })).toBe("15:30");
    expect(isReminderTime("15:30")).toBe(true);
    expect(isReminderTime("15:10")).toBe(false);
    expect(isReminderTime("25:00")).toBe(false);
  });

  it("finns på alla incheckningssidans språk med projektnamn och klockslag", () => {
    for (const { code } of LANGUAGES) {
      const t = REMINDER_TEXT[code];
      expect(t, code).toBeTruthy();
      for (const v of Object.values(t)) expect(v.length, code).toBeGreaterThan(3);
      expect(t.body, code).toContain("{project}");
      expect(t.on, code).toContain("{time}");
    }
  });

  it("skickar bara till kända notistjänster", () => {
    expect(isPushEndpoint("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
    expect(isPushEndpoint("https://web.push.apple.com/abc")).toBe(true);
    expect(isPushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/abc")).toBe(true);
    expect(isPushEndpoint("http://fcm.googleapis.com/fcm/send/abc")).toBe(false);
    expect(isPushEndpoint("https://evil.example.com/fcm.googleapis.com")).toBe(false);
    expect(isPushEndpoint("https://fcm.googleapis.com.evil.se/x")).toBe(false);
    expect(isPushEndpoint("https://169.254.169.254/latest")).toBe(false);
  });
});
