/** OB, avvikelser och löneunderlag för Restaurangboken. Webbläsarsäkert. */
/**
 * OB-regler per verksamhet. Standard följer Gröna riksavtalet (Visita–HRF 2025–2027):
 * mån–fre 20–06, lördag och aftnar 16–06, söndag och helgdag 06–06, nattillägg 01–06 alla dagar,
 * påbörjad halvtimme räknas som hel. Varje fönster börjar på sin dag och slutar samma dag om
 * "till" är senare än "från", annars nästa dag (lika tider = dygnet runt).
 */
export type ObWindow = { enabled: boolean; start: string; end: string };
export type ObRuleKey = "weekday" | "saturday" | "sunday" | "night";
export type ObSettings = { version: 2; weekday: ObWindow; saturday: ObWindow; sunday: ObWindow; night: ObWindow; holidays: boolean; roundHalfHour: boolean };

export const DEFAULT_OB: ObSettings = {
  version: 2,
  weekday: { enabled: true, start: "20:00", end: "06:00" },
  saturday: { enabled: true, start: "16:00", end: "06:00" },
  sunday: { enabled: true, start: "06:00", end: "06:00" },
  night: { enabled: true, start: "01:00", end: "06:00" },
  holidays: true,
  roundHalfHour: true,
};

export const agreementDefaultOb = (): ObSettings => JSON.parse(JSON.stringify(DEFAULT_OB)) as ObSettings;

const HM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const asObj = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>;

/** Läser sparade inställningar. Äldre format (före avtalsstandarden) ger avtalets standard. */
export function parseObSettings(v: unknown): ObSettings {
  const o = asObj(v);
  if (o["version"] !== 2) return agreementDefaultOb();
  const w = (x: unknown, d: ObWindow): ObWindow => {
    const r = asObj(x);
    const t = (y: unknown, fb: string) => (typeof y === "string" && HM_RE.test(y) ? y : fb);
    return { enabled: typeof r["enabled"] === "boolean" ? r["enabled"] : d.enabled, start: t(r["start"], d.start), end: t(r["end"], d.end) };
  };
  return {
    version: 2,
    weekday: w(o["weekday"], DEFAULT_OB.weekday),
    saturday: w(o["saturday"], DEFAULT_OB.saturday),
    sunday: w(o["sunday"], DEFAULT_OB.sunday),
    night: w(o["night"], DEFAULT_OB.night),
    holidays: typeof o["holidays"] === "boolean" ? o["holidays"] : DEFAULT_OB.holidays,
    roundHalfHour: typeof o["roundHalfHour"] === "boolean" ? o["roundHalfHour"] : DEFAULT_OB.roundHalfHour,
  };
}

export const isAgreementDefault = (s: ObSettings) => JSON.stringify(parseObSettings(s)) === JSON.stringify(DEFAULT_OB);

/** Kort beskrivning av ett fönster, t.ex. "20:00–06:00 nästa dag". */
export function describeObWindow(w: ObWindow): string {
  if (!w.enabled) return "Ingen OB";
  if (w.start === w.end) return `Dygnet runt från ${w.start}`;
  return mins(w.end) > mins(w.start) ? `${w.start}–${w.end}` : `${w.start}–${w.end} nästa dag`;
}

const mins = (hm: string) => { const [h = 0, m = 0] = hm.split(":").map(Number); return h * 60 + m; };

/** Påskdagen (gregoriansk kalender) som "YYYY-MM-DD". */
function easter(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(y, month - 1, day));
}
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400_000);
/** Första datum från och med (månad, dag) som är given veckodag (0=sön..6=lör). */
const firstWeekdayFrom = (y: number, month: number, day: number, wd: number) => { const d = new Date(Date.UTC(y, month - 1, day)); return addDays(d, (wd - d.getUTCDay() + 7) % 7); };

const calendarCache = new Map<number, { holidays: Set<string>; eves: Set<string> }>();
/** Svenska helgdagar (räknas som söndag) och midsommar-, jul- och nyårsafton (räknas som lördag). */
export function swedishCalendar(y: number) {
  const hit = calendarCache.get(y);
  if (hit) return hit;
  const e = easter(y);
  const midsommardagen = firstWeekdayFrom(y, 6, 20, 6);
  const holidays = new Set([
    `${y}-01-01`, `${y}-01-06`, iso(addDays(e, -2)), iso(e), iso(addDays(e, 1)), `${y}-05-01`, iso(addDays(e, 39)), iso(addDays(e, 49)),
    `${y}-06-06`, iso(midsommardagen), iso(firstWeekdayFrom(y, 10, 31, 6)), `${y}-12-25`, `${y}-12-26`,
  ]);
  const eves = new Set([iso(addDays(midsommardagen, -1)), `${y}-12-24`, `${y}-12-31`]);
  const cal = { holidays, eves };
  calendarCache.set(y, cal);
  return cal;
}

/** Lokal (Europe/Stockholm) dag: datum, veckodag 0=mån..6=sön och minut på dygnet. */
function local(ms: number) {
  const parts = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(ms));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  const date = `${get("year")}-${get("month")}-${get("day")}`;
  const day = (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;
  return { date, day, minute: Number(get("hour")) * 60 + Number(get("minute")) };
}

type DayRule = "weekday" | "saturday" | "sunday";
function dayRule(date: string, day: number, s: ObSettings): DayRule {
  if (s.holidays) {
    const cal = swedishCalendar(Number(date.slice(0, 4)));
    if (cal.holidays.has(date)) return "sunday";
    if (cal.eves.has(date)) return "saturday";
  }
  return day === 5 ? "saturday" : day === 6 ? "sunday" : "weekday";
}
/** Minuten ligger i fönstret som börjar samma dag. */
function inToday(w: ObWindow, minute: number) {
  if (!w.enabled) return false;
  const st = mins(w.start), en = mins(w.end);
  return en > st ? minute >= st && minute < en : minute >= st;
}
/** Minuten ligger i föregående dags fönster som fortsätter efter midnatt. */
function inCarry(w: ObWindow, minute: number) {
  if (!w.enabled) return false;
  const st = mins(w.start), en = mins(w.end);
  return en <= st && minute < en;
}

/** Klassar en lokal minut. `night` är ett tillägg ovanpå övrig OB. */
export function classifyMinute(date: string, day: number, minute: number, s: ObSettings): { ob: "ordinary" | "weekday" | "weekend"; night: boolean } {
  const prev = iso(addDays(new Date(`${date}T12:00:00Z`), -1));
  const today = dayRule(date, day, s), before = dayRule(prev, (day + 6) % 7, s);
  const hits: DayRule[] = [];
  if (inToday(s[today], minute)) hits.push(today);
  if (inCarry(s[before], minute)) hits.push(before);
  const ob = hits.length === 0 ? "ordinary" : hits.some((r) => r !== "weekday") ? "weekend" : "weekday";
  return { ob, night: inToday(s.night, minute) || inCarry(s.night, minute) };
}

export type ObSplit = { ordinary: number; weekday: number; weekend: number; night: number; total: number };

export function splitInterval(startMs: number, endMs: number, s: ObSettings): ObSplit {
  const r = { ordinary: 0, weekday: 0, weekend: 0, night: 0 };
  for (let t = startMs; t < endMs; t += 60_000) {
    const { date, day, minute } = local(t);
    const c = classifyMinute(date, day, minute, s);
    r[c.ob] += 1;
    if (c.night) r.night += 1;
  }
  const h = (n: number) => Math.round((n / 60) * 100) / 100;
  const ob = (n: number) => (s.roundHalfHour ? Math.ceil(n / 30) / 2 : h(n));
  return { ordinary: h(r.ordinary), weekday: ob(r.weekday), weekend: ob(r.weekend), night: ob(r.night), total: h(r.ordinary + r.weekday + r.weekend) };
}

export type Interval = { employee_id: string; start: number; end: number };
/** Parar in/ut per person; ut mer än 16 h efter in räknas inte. */
export function pairCheckIns(events: { employee_id: string; type: "in" | "out"; ts: string }[]): Interval[] {
  const by = new Map<string, typeof events>();
  for (const e of events) by.set(e.employee_id, [...(by.get(e.employee_id) ?? []), e]);
  const out: Interval[] = [];
  for (const [emp, list] of by) {
    let open: number | null = null;
    for (const e of [...list].sort((a, b) => a.ts.localeCompare(b.ts))) {
      const t = Date.parse(e.ts);
      if (e.type === "in") open = t;
      else if (open !== null) { if (t - open <= 16 * 3600_000) out.push({ employee_id: emp, start: open, end: t }); open = null; }
    }
  }
  return out;
}

export type ShiftLike = { employee_id: string; shift_date: string; start_time: string; end_time: string };
export type Deviation = { employee_id: string; date: string; kind: "early" | "late" | "unplanned" | "missing" | "short"; minutes: number; text: string };

const stockholmMs = (date: string, hm: string) => {
  const guess = Date.parse(`${date}T${hm}:00Z`);
  const { minute } = local(guess);
  const off = ((minute - mins(hm)) + 1440) % 1440; // 60 eller 120
  return guess - (off > 720 ? off - 1440 : off) * 60_000;
};
const localDate = (ms: number) => new Date(ms).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });

/** Jämför schemalagda pass med stämplingar. Tolerans i minuter. */
export function findDeviations(shifts: ShiftLike[], intervals: Interval[], tolerance = 15): Deviation[] {
  const res: Deviation[] = [];
  const used = new Set<Interval>();
  for (const s of shifts) {
    const ps = stockholmMs(s.shift_date, s.start_time.slice(0, 5)), pe = stockholmMs(s.shift_date, s.end_time.slice(0, 5));
    const match = intervals.find((i) => !used.has(i) && i.employee_id === s.employee_id && i.start < pe + 3600_000 && i.end > ps - 3600_000);
    if (!match) { res.push({ employee_id: s.employee_id, date: s.shift_date, kind: "missing", minutes: Math.round((pe - ps) / 60000), text: "Schemalagd men ingen stämpling" }); continue; }
    used.add(match);
    const early = Math.round((ps - match.start) / 60000), late = Math.round((match.end - pe) / 60000);
    if (early > tolerance) res.push({ employee_id: s.employee_id, date: s.shift_date, kind: "early", minutes: early, text: `Började ${early} min före schemat` });
    if (late > tolerance) res.push({ employee_id: s.employee_id, date: s.shift_date, kind: "late", minutes: late, text: `Slutade ${late} min efter schemat` });
    if (-late > tolerance) res.push({ employee_id: s.employee_id, date: s.shift_date, kind: "short", minutes: -late, text: `Slutade ${-late} min före schemat` });
  }
  for (const i of intervals) if (!used.has(i)) res.push({ employee_id: i.employee_id, date: localDate(i.start), kind: "unplanned", minutes: Math.round((i.end - i.start) / 60000), text: "Stämplat pass utan schema" });
  return res.sort((a, b) => a.date.localeCompare(b.date));
}

export type PayrollRow = { name: string; personal_number: string } & ObSplit & { shifts: number; meals: number };
/** Personalmåltider: ett pass på minst 4 timmar räknas som en måltid (underlag, ingen skatteberäkning). */
export function buildPayroll(intervals: Interval[], people: Map<string, { name: string; personal_number: string }>, s: ObSettings): PayrollRow[] {
  const rows = new Map<string, PayrollRow>();
  for (const i of intervals) {
    const p = people.get(i.employee_id) ?? { name: "Okänd", personal_number: "" };
    const r = rows.get(i.employee_id) ?? { ...p, ordinary: 0, weekday: 0, weekend: 0, night: 0, total: 0, shifts: 0, meals: 0 };
    const sp = splitInterval(i.start, i.end, s);
    r.ordinary += sp.ordinary; r.weekday += sp.weekday; r.weekend += sp.weekend; r.night += sp.night; r.total += sp.total; r.shifts += 1;
    if (sp.total >= 4) r.meals += 1;
    rows.set(i.employee_id, r);
  }
  const f = (n: number) => Math.round(n * 100) / 100;
  return [...rows.values()].map((r) => ({ ...r, ordinary: f(r.ordinary), weekday: f(r.weekday), weekend: f(r.weekend), night: f(r.night), total: f(r.total) })).sort((a, b) => a.name.localeCompare(b.name, "sv"));
}

export function payrollCsv(rows: PayrollRow[]): string {
  const n = (x: number) => x.toFixed(2).replace(".", ",");
  const esc = (x: string) => `"${x.replace(/"/g, '""')}"`;
  return ["Namn;Personnummer;Ordinarie timmar;OB vardag;OB helg;Nattillägg 01–06;Totalt;Antal pass;Personalmåltider", ...rows.map((r) => [esc(r.name), esc(r.personal_number), n(r.ordinary), n(r.weekday), n(r.weekend), n(r.night), n(r.total), r.shifts, r.meals].join(";"))].join("\r\n");
}

/** Importvänlig lönefil: en rad per person och löneart (timmar), utan belopp. */
export function payrollImportCsv(rows: PayrollRow[], period: string): string {
  const n = (x: number) => x.toFixed(2).replace(".", ",");
  const esc = (x: string) => `"${x.replace(/"/g, '""')}"`;
  const out = ["Period;Personnummer;Namn;Löneart;Antal;Enhet"];
  for (const r of rows) {
    const items: [string, number, string][] = [["Ordinarie tid", r.ordinary, "tim"], ["OB vardag", r.weekday, "tim"], ["OB helg", r.weekend, "tim"], ["OB natt", r.night, "tim"], ["Personalmåltider", r.meals, "st"]];
    for (const [art, v, unit] of items) if (v > 0) out.push([period, esc(r.personal_number), esc(r.name), art, unit === "st" ? String(v) : n(v), unit].join(";"));
  }
  return out.join("\r\n");
}
