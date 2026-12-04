import { describe, expect, it } from "vitest";
import {
  DEFAULT_ITEMS, DEFAULT_SETTINGS, effectiveTemplate, groupItems, diarySafetyRoundLine, diarySafetyRounds, newRoundItems, reminderRecipients, roundProgress, roundSuggestions, safetyReminderDue, safetyRoundDateError, signBlockers,
  type RoundItem, type SafetySettings,
} from "./safety-round";

const on: SafetySettings = { ...DEFAULT_SETTINGS, reminderEnabled: true, weekday: 0, time: "07:00" };
// 2026-12-07 är en måndag.
const due = (over: Partial<Parameters<typeof safetyReminderDue>[0]> = {}) =>
  safetyReminderDue({ settings: on, today: "2026-12-07", weekday: 0, nowMinutes: 7 * 60 + 5, lastReminder: null, lastSignedRound: null, ...over });

describe("skyddsrondens datum", () => {
  it("tillåter dagens datum men inte bakdatering av en ny rond", () => {
    expect(safetyRoundDateError("2026-12-04", "2026-12-04")).toBeNull();
    expect(safetyRoundDateError("2026-12-03", "2026-12-04")).not.toBeNull();
    expect(safetyRoundDateError("2026-12-03", "2026-12-04", "2026-12-04")).not.toBeNull();
  });
  it("behåller äldre sparade datum utan att tillåta annan bakdatering", () => {
    expect(safetyRoundDateError("2026-12-03", "2026-12-04", "2026-12-03")).toBeNull();
    expect(safetyRoundDateError("2026-12-02", "2026-12-04", "2026-12-03")).not.toBeNull();
  });
  it("behåller spärren mot framtida datum", () => {
    expect(safetyRoundDateError("2026-12-05", "2026-12-04")).not.toBeNull();
  });
});

describe("skyddsrondens påminnelse", () => {
  it("är av från start", () => {
    expect(DEFAULT_SETTINGS.reminderEnabled).toBe(false);
    expect(due({ settings: DEFAULT_SETTINGS })).toBe(false);
  });
  it("går ut på vald veckodag och tid", () => {
    expect(due()).toBe(true);
    expect(due({ weekday: 1 })).toBe(false);
    expect(due({ nowMinutes: 6 * 60 + 55 })).toBe(false);
    expect(due({ nowMinutes: 7 * 60 + 45 })).toBe(false);
  });
  it("följer valt intervall", () => {
    expect(due({ lastReminder: "2026-11-30" })).toBe(true);
    const biweekly = { ...on, intervalDays: 14 as const };
    expect(due({ settings: biweekly, lastReminder: "2026-11-30" })).toBe(false);
    expect(due({ settings: biweekly, lastReminder: "2026-11-23" })).toBe(true);
    expect(due({ settings: { ...on, intervalDays: 28 }, lastReminder: "2026-11-16" })).toBe(false);
  });
  it("går inte ut när dagens rond redan är godkänd eller utanför projektets period", () => {
    expect(due({ lastSignedRound: "2026-12-07" })).toBe(false);
    expect(due({ lastSignedRound: "2026-12-04" })).toBe(true);
    expect(due({ start: "2026-12-08" })).toBe(false);
    expect(due({ end: "2026-12-06" })).toBe(false);
  });
  it("går till administratörer, BAS-U och skyddsombud men inte till övriga", () => {
    const admins = [{ userId: "u1", email: "chef@bygg.se" }];
    const people = [
      { name: "Bo", role: "BAS-U · Platschef", email: "Bo@bygg.se" },
      { name: "Siv", role: "Skyddsombud", email: null },
      { name: "Åke", role: "Snickare", email: "ake@bygg.se" },
    ];
    const r = reminderRecipients({ ...on, extraEmails: ["iso@bygg.se"] }, admins, people);
    expect(r.emails.sort()).toEqual(["bo@bygg.se", "chef@bygg.se", "iso@bygg.se"]);
    expect(r.users).toEqual(["u1"]);
    expect(reminderRecipients({ ...on, toAdmins: false, toBasU: false, notifyApp: false }, admins, people)).toEqual({ emails: [], users: [] });
    expect(reminderRecipients({ ...on, notifyEmail: false }, admins, people).emails).toEqual([]);
  });
});

describe("skyddsrondens checklista", () => {
  it("stänger av valda grundpunkter och lägger till projektets egna", () => {
    const first = DEFAULT_ITEMS[0]!;
    const own = { id: "egen-abc", category: "Projektets egna punkter", label: "Schakt vid spårväg" };
    const t = effectiveTemplate({ hiddenItems: [first.id], customItems: [own] });
    expect(t).toHaveLength(DEFAULT_ITEMS.length);
    expect(t.some((i) => i.id === first.id)).toBe(false);
    expect(groupItems(t).at(-1)).toEqual({ category: "Projektets egna punkter", items: [own] });
  });
  it("kräver att varje punkt är genomgången och att varje avvikelse är beskriven", () => {
    const items: RoundItem[] = newRoundItems(DEFAULT_ITEMS.slice(0, 3));
    expect(signBlockers({ items, deviationItemIds: [], responsibleName: "Bo" })).toEqual(["3 punkter är inte genomgångna"]);
    items[0]!.status = "ok"; items[1]!.status = "deviation"; items[2]!.status = "na";
    expect(roundProgress(items)).toMatchObject({ total: 3, done: 3, ok: 1, deviations: 1, na: 1, percent: 100 });
    expect(signBlockers({ items, deviationItemIds: [], responsibleName: "Bo" })).toEqual(["1 avvikelse saknar beskrivning"]);
    expect(signBlockers({ items, deviationItemIds: [items[1]!.id], responsibleName: " " })).toEqual(["Ansvarig för ronden saknas"]);
    expect(signBlockers({ items, deviationItemIds: [items[1]!.id], responsibleName: "Bo" })).toEqual([]);
  });
  it("godkänner inte en rond där allt är markerat som ej aktuellt", () => {
    const items = newRoundItems(DEFAULT_ITEMS.slice(0, 2)).map((i) => ({ ...i, status: "na" as const }));
    expect(signBlockers({ items, deviationItemIds: [], responsibleName: "Bo" })).toEqual(["Minst en punkt måste vara kontrollerad"]);
  });
});

describe("namnförslag i protokollet", () => {
  const people = [
    { name: "Anna Berg", company: "Bygg AB", tags: ["BAS-U"] },
    { name: "Olle Ek", company: "El AB", tags: ["Skyddsombud"] },
    { name: "Sara Lind", company: "Måleri AB", tags: [] },
  ];
  it("föreslår taggade personer från projektet först", () => {
    const s = roundSuggestions({ people, last: null, me: "Erik Admin" });
    expect(s.responsible).toEqual(["Anna Berg", "Erik Admin"]);
    expect(s.rep).toEqual(["Olle Ek"]);
    expect(s.participants.map((p) => p.name)).toEqual(["Anna Berg", "Olle Ek"]);
    expect(s.everyone.map((p) => p.name)).toEqual(["Anna Berg", "Olle Ek", "Sara Lind"]);
  });
  it("tar namnen från förra godkända ronden när ingen är taggad", () => {
    const last = { responsibleName: "Karin Bas", repName: "Per Ombud", participants: [{ name: "Sara Lind", company: "Måleri AB", role: "" }, { name: "Sara Lind", company: "", role: "" }] };
    const s = roundSuggestions({ people: [people[2]!], last, me: "Erik Admin" });
    expect(s.responsible).toEqual(["Karin Bas", "Erik Admin"]);
    expect(s.rep).toEqual(["Per Ombud"]);
    expect(s.participants).toEqual([{ name: "Sara Lind", company: "Måleri AB", role: "" }]);
  });
  it("lämnar fälten tomma när projektet saknar uppgifter", () => {
    expect(roundSuggestions({ people: [], last: null, me: "" })).toEqual({ responsible: [], rep: [], participants: [], everyone: [] });
  });
});

describe("skyddsrond i entreprenaddagboken", () => {
  const items = [{ id: "a", category: "Fallrisker", label: "Räcken", status: "ok" }, { id: "b", category: "Fallrisker", label: "Ställning", status: "deviation" }, { id: "c", category: "El", label: "Kablar", status: "na" }];
  const row = (over: object) => ({ id: "r1", round_no: 1, round_date: "2026-12-03", status: "signed", signed_name: "Erik Admin", items, ...over });
  it("för in godkända protokoll den dag ronden gicks", () => {
    const rounds = diarySafetyRounds([row({}), row({ id: "r2", round_no: 2, status: "draft" }), row({ id: "r3", round_no: 3, round_date: "2026-12-04" })], "2026-12-03");
    expect(rounds).toEqual([{ id: "r1", roundNo: 1, signedName: "Erik Admin", checked: 2, deviations: 1 }]);
  });
  it("skriver en rad med resultat och vem som godkände", () => {
    expect(diarySafetyRoundLine({ id: "r1", roundNo: 1, signedName: "Erik Admin", checked: 24, deviations: 0 })).toBe("Skyddsrond nr 1: 24 punkter kontrollerade, inga avvikelser. Protokollet godkänt av Erik Admin.");
    expect(diarySafetyRoundLine({ id: "r1", roundNo: 2, signedName: null, checked: 20, deviations: 1 })).toBe("Skyddsrond nr 2: 20 punkter kontrollerade, 1 avvikelse.");
  });
});
