import { describe, expect, it } from "vitest";
import { EK_REMINDER_IDS, ekReminderPlan, nextMorning } from "./ek-reminders";

const now = new Date("2027-01-11T10:00:00Z"); // måndag 11:00 svensk tid

describe("telefonens påminnelser", () => {
  it("påminner klockan åtta svensk tid", () => {
    expect(nextMorning(now).toISOString()).toBe("2027-01-12T07:00:00.000Z");
    expect(nextMorning(new Date("2027-07-01T03:00:00Z")).toISOString()).toBe("2027-07-01T06:00:00.000Z");
  });
  it("inget att påminna om utan klara eller fakturerade jobb", () => {
    expect(ekReminderPlan([{ status: "godkant" }, { status: "klart", invoiced_at: "2026-12-01T10:00:00Z", paid_at: "2026-12-20T10:00:00Z" }], now)).toEqual([]);
  });
  it("påminner om att fakturera tre dagar efter att jobbet blev klart", () => {
    const plan = ekReminderPlan([{ status: "klart", updated_at: "2027-01-11T09:00:00Z" }], now);
    expect(plan).toEqual([{ id: EK_REMINDER_IDS.invoice, title: "Entreprenadkoll", body: "Du har ett jobb att fakturera.", at: new Date("2027-01-15T07:00:00Z") }]);
  });
  it("väntar en vecka när jobbet redan legat längre än tre dagar, och räknar alla jobb", () => {
    const plan = ekReminderPlan([{ status: "klart", updated_at: "2026-12-20T09:00:00Z" }, { status: "klart", updated_at: "2027-01-10T09:00:00Z" }], now);
    expect(plan[0]?.body).toBe("Du har 2 jobb att fakturera.");
    expect(plan[0]?.at.toISOString()).toBe("2027-01-18T07:00:00.000Z");
  });
  it("påminner morgonen efter att närmaste betalningstid gått ut, aldrig för redan förfallna eller betalda", () => {
    const plan = ekReminderPlan([
      { status: "klart", invoiced_at: "2026-12-01T10:00:00Z", payment_days: 10 },
      { status: "klart", invoiced_at: "2027-01-05T10:00:00Z", payment_days: 14 },
      { status: "klart", invoiced_at: "2027-01-08T10:00:00Z" },
      { status: "klart", invoiced_at: "2027-01-01T10:00:00Z", payment_days: 14, paid_at: "2027-01-09T10:00:00Z" },
    ], now);
    expect(plan.map(item => [item.id, item.at.toISOString()])).toEqual([[EK_REMINDER_IDS.overdue, "2027-01-20T07:00:00.000Z"]]);
  });
});
