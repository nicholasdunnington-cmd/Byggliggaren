import { analyzeAttendance, validatedAttendancePairs, attendanceKey } from "./attendance-analysis";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_OB, splitInterval, findDeviations, buildPayroll, intervalsFromPairs, parseObSettings, payrollImportCsv, swedishCalendar, type ObSettings } from "./restaurant-ob";
const at = (s: string) => Date.parse(s);
const split = (from: string, to: string, s: ObSettings = DEFAULT_OB) => splitInterval(at(from), at(to), s);

describe("OB enligt Gröna riksavtalet som standard", () => {
  it("tisdag 17–23:30 ger 3 h ordinarie och 3,5 h OB vardag (från 20.00)", () => {
    assert.deepEqual(split("2026-11-10T17:00:00+01:00", "2026-11-10T23:30:00+01:00"), { ordinary: 3, weekday: 3.5, weekend: 0, night: 0, total: 6.5 });
  });
  it("lördag 09–13 ger ingen OB (lördags-OB börjar 16.00)", () => {
    const r = split("2026-11-14T09:00:00+01:00", "2026-11-14T13:00:00+01:00");
    assert.deepEqual([r.ordinary, r.weekend], [4, 0]);
  });
  it("lördag 14–18 ger 2 h ordinarie och 2 h OB helg", () => {
    const r = split("2026-11-14T14:00:00+01:00", "2026-11-14T18:00:00+01:00");
    assert.deepEqual([r.ordinary, r.weekend], [2, 2]);
  });
  it("lördag 18–02 ger 8 h OB och 1 h nattillägg", () => {
    const r = split("2026-11-14T18:00:00+01:00", "2026-11-15T02:00:00+01:00");
    assert.deepEqual([r.ordinary, r.weekend, r.night], [0, 8, 1]);
  });
  it("söndag dagtid är OB hela passet", () => {
    assert.equal(split("2026-11-15T10:00:00+01:00", "2026-11-15T14:00:00+01:00").weekend, 4);
  });
  it("fredag 18–22 ger 2 h ordinarie och 2 h OB vardag", () => {
    const r = split("2026-11-13T18:00:00+01:00", "2026-11-13T22:00:00+01:00");
    assert.deepEqual([r.ordinary, r.weekday, r.weekend], [2, 2, 0]);
  });
  it("natten mot lördag 00–06 är OB vardag från fredagen, med nattillägg 01–06", () => {
    const r = split("2026-11-14T00:00:00+01:00", "2026-11-14T06:00:00+01:00");
    assert.deepEqual([r.ordinary, r.weekday, r.night], [0, 6, 5]);
  });
  it("måndag 05–07 räknar söndagens OB till 06.00", () => {
    const r = split("2026-11-16T05:00:00+01:00", "2026-11-16T07:00:00+01:00");
    assert.deepEqual([r.ordinary, r.weekend], [1, 1]);
  });
  it("juldagen (fredag 2026) räknas som helgdag hela dygnet", () => {
    assert.equal(split("2026-12-25T10:00:00+01:00", "2026-12-25T14:00:00+01:00").weekend, 4);
  });
  it("julafton (torsdag 2026) räknas som lördag: OB från 16.00", () => {
    const r = split("2026-12-24T14:00:00+01:00", "2026-12-24T18:00:00+01:00");
    assert.deepEqual([r.ordinary, r.weekend], [2, 2]);
  });
  it("midsommarafton 2026 är fredag 19 juni och långfredag 2026 är 3 april", () => {
    const cal = swedishCalendar(2026);
    assert.ok(cal.eves.has("2026-06-19"));
    assert.ok(cal.holidays.has("2026-04-03"));
    assert.ok(cal.holidays.has("2026-05-14")); // Kristi himmelsfärd
  });
  it("påbörjad halvtimme OB räknas som hel halvtimme", () => {
    const r = split("2026-11-10T19:00:00+01:00", "2026-11-10T20:10:00+01:00");
    assert.deepEqual([r.ordinary, r.weekday], [1, 0.5]);
  });
});

describe("verksamheten ändrar själv OB-reglerna", () => {
  it("vardags-OB från 19.00 ger 3 h OB på ett pass 18–22", () => {
    const s = { ...DEFAULT_OB, weekday: { enabled: true, start: "19:00", end: "06:00" } };
    assert.equal(split("2026-11-10T18:00:00+01:00", "2026-11-10T22:00:00+01:00", s).weekday, 3);
  });
  it("avstängt nattillägg ger 0 h natt", () => {
    const s = { ...DEFAULT_OB, night: { ...DEFAULT_OB.night, enabled: false } };
    assert.equal(split("2026-11-14T18:00:00+01:00", "2026-11-15T02:00:00+01:00", s).night, 0);
  });
  it("utan helgdagar räknas juldagen (fredag) som vardag", () => {
    const r = split("2026-12-25T10:00:00+01:00", "2026-12-25T14:00:00+01:00", { ...DEFAULT_OB, holidays: false });
    assert.deepEqual([r.ordinary, r.weekend], [4, 0]);
  });
  it("utan avrundning räknas exakta minuter", () => {
    assert.equal(split("2026-11-10T19:00:00+01:00", "2026-11-10T20:10:00+01:00", { ...DEFAULT_OB, roundHalfHour: false }).weekday, 0.17);
  });
  it("sparade inställningar i äldre format ger avtalets standard", () => {
    assert.deepEqual(parseObSettings({ weekdayStart: "20:00", weekdayEnd: "06:00", weekendStart: "20:00", weekendEnd: "06:00" }), DEFAULT_OB);
  });
  it("sparade egna tider läses tillbaka", () => {
    const own = { ...DEFAULT_OB, saturday: { enabled: true, start: "14:00", end: "06:00" } };
    assert.deepEqual(parseObSettings(JSON.parse(JSON.stringify(own))).saturday, { enabled: true, start: "14:00", end: "06:00" });
  });
});

describe("avvikelser och löneunderlag", () => {
  const iv = intervalsFromPairs([{ employee_id: "a", type: "in", ts: "2026-11-10T15:00:00Z" }, { employee_id: "a", type: "out", ts: "2026-11-10T22:45:00Z" }]);
  it("flaggar sen utstämpling över 15 min", () => {
    const d = findDeviations([{ employee_id: "a", shift_date: "2026-11-10", start_time: "16:00:00", end_time: "23:00:00" }], iv);
    assert.deepEqual(d.map((x) => [x.kind, x.minutes]), [["late", 45]]);
  });
  it("flaggar schemalagt pass utan stämpling och oplanerat pass", () => {
    const d = findDeviations([{ employee_id: "b", shift_date: "2026-11-11", start_time: "10:00", end_time: "14:00" }], iv);
    assert.deepEqual(d.map((x) => x.kind).sort(), ["missing", "unplanned"]);
  });
  it("pass på minst 4 h ger en personalmåltid", () => {
    assert.equal(buildPayroll(iv, new Map([["a", { name: "A", personal_number: "" }]]), DEFAULT_OB)[0]?.meals, 1);
  });
  it("lönefilen får en egen rad för nattillägg", () => {
    const csv = payrollImportCsv([{ name: "A", personal_number: "1", ordinary: 0, weekday: 0, weekend: 8, night: 1, total: 8, shifts: 1, meals: 1 }], "2026-11");
    assert.ok(csv.split("\r\n").includes('2026-11;"1";"A";OB natt;1,00;tim'));
  });
});

describe("löneunderlaget räknar på samma granskade pass som Arbetade timmar", () => {
  const ev = (id: string, type: string, ts: string) => ({ id, employee_id: "a", type, ts });
  const hours = (events: ReturnType<typeof ev>[], reviews = new Set<string>()) =>
    intervalsFromPairs(validatedAttendancePairs(events, analyzeAttendance(events, reviews, Date.parse("2026-12-01T00:00:00Z")))).map((i) => (i.end - i.start) / 3600_000);
  it("dubbel incheckning räknas från den första", () => {
    assert.deepEqual(hours([ev("1", "in", "2026-11-10T08:00:00Z"), ev("2", "in", "2026-11-10T09:00:00Z"), ev("3", "out", "2026-11-10T16:00:00Z")]), [8]);
  });
  it("långt pass räknas först när det är granskat", () => {
    const long = [ev("1", "in", "2026-11-10T06:00:00Z"), ev("2", "out", "2026-11-11T00:00:00Z")];
    assert.deepEqual(hours(long), []);
    assert.deepEqual(hours(long, new Set([attendanceKey("long_shift", long)])), [18]);
  });
  it("pass över midnatt hålls ihop", () => {
    assert.deepEqual(hours([ev("1", "in", "2026-11-10T20:00:00Z"), ev("2", "out", "2026-11-11T02:30:00Z")]), [6.5]);
  });
});
