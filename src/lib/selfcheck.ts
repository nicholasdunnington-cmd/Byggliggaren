// Restaurangboken: egenkontroll för livsmedel (grundförutsättningar + temperaturlogg).
// Webbläsarsäker – delas av projektsidan, personalens mobilsida, PDF-exporten och testerna.

export type SelfcheckKind = "temp" | "check";
export type SelfcheckFrequency = "daily" | "weekly" | "monthly" | "as_needed";

export type SelfcheckPoint = {
  id: string;
  name: string;
  kind: SelfcheckKind;
  frequency: SelfcheckFrequency;
  min_temp: number | null;
  max_temp: number | null;
  help_key: string | null;
  sort: number;
  archived_at: string | null;
  created_at: string;
};

export type SelfcheckLog = {
  id: string;
  point_id: string;
  log_date: string;
  value: number | null;
  ok: boolean;
  limit_min: number | null;
  limit_max: number | null;
  action: string | null;
  note: string | null;
  signed_by_name: string;
  signed_at: string;
};

export const SELFCHECK_FREQUENCY_LABEL: Record<SelfcheckFrequency, string> = {
  daily: "Varje dag",
  weekly: "Varje vecka",
  monthly: "Varje månad",
  as_needed: "Vid behov",
};

export const SELFCHECK_SECTION_TITLE: Record<SelfcheckFrequency, string> = {
  daily: "Idag",
  weekly: "Den här veckan",
  monthly: "Den här månaden",
  as_needed: "Vid behov",
};

export type SelfcheckHelp = { title: string; krav: string; rad: string };

/** Korta förklaringar bakom frågetecknet. Riktvärden – märkningen och det egna programmet gäller alltid. */
export const SELFCHECK_HELP: Record<string, SelfcheckHelp> = {
  kyl: {
    title: "Kylförvaring",
    krav: "Kylvaror ska förvaras vid den temperatur som står på förpackningen. Vanligt riktvärde är högst +8 °C, och högst +4 °C för till exempel kött, färs och fisk.",
    rad: "Mät på samma ställe varje gång och vänta tills dörren varit stängd en stund. Har ni känsliga varor i kylen – sänk gränsvärdet till +4 °C.",
  },
  frys: {
    title: "Frysförvaring",
    krav: "Djupfrysta livsmedel ska hållas vid −18 °C eller kallare.",
    rad: "Överfyll inte frysen och frosta av regelbundet. Varor som tinat ska inte frysas om.",
  },
  varmhallning: {
    title: "Varmhållning",
    krav: "Mat som hålls varm ska vara minst +60 °C i hela maten.",
    rad: "Mät i mitten av kärlet. Går temperaturen under +60 °C: värm upp ordentligt igen eller kassera, och notera vad ni gjorde.",
  },
  nedkylning: {
    title: "Nedkylning",
    krav: "Varm mat som ska sparas behöver kylas ned snabbt – riktvärdet är ned till +8 °C inom cirka fyra timmar.",
    rad: "Dela upp maten i grunda kärl och använd kylbad eller blast chiller. Skriv gärna tid i anteckningen.",
  },
  upphettning: {
    title: "Upphettning",
    krav: "Vid tillagning och återuppvärmning är riktvärdet minst +70 °C i kärnan.",
    rad: "Mät i den tjockaste delen. Rengör termometern mellan mätningarna.",
  },
  mottagning: {
    title: "Varumottagning",
    krav: "Kontrollera att kylvaror och frysta varor håller rätt temperatur vid leverans och att förpackningar och märkning är hela.",
    rad: "Gör ett stickprov per leverans. Ta inte emot varor som är för varma – notera leverantör och vad ni gjorde.",
  },
  disk: {
    title: "Diskmaskin",
    krav: "Disken ska bli ren och hygieniskt säker. Vanligt riktvärde i branschen är minst +80 °C i slutsköljningen.",
    rad: "Läs av maskinens display under slutsköljningen. Rengör silar och spolarmar när ni ändå kontrollerar.",
  },
  rengoring: {
    title: "Rengöring",
    krav: "Lokaler, utrustning och redskap ska hållas rena och i gott skick så att maten inte förorenas.",
    rad: "Följ ert städschema och bocka av när det är gjort. Glöm inte handtag, skärbrädor och golvbrunnar.",
  },
  hygien: {
    title: "Personlig hygien",
    krav: "Alla som hanterar livsmedel ska ha god personlig hygien, rena arbetskläder och tvätta händerna ofta. Den som är magsjuk ska inte hantera mat.",
    rad: "Se till att tvål, pappershanddukar och handsprit finns vid varje tvättställ.",
  },
  skadedjur: {
    title: "Skadedjur",
    krav: "Lokalerna ska skyddas mot skadedjur, och ni ska hålla uppsikt över tecken på till exempel möss och insekter.",
    rad: "Titta efter spillning och gnagmärken i lager, soprum och bakom utrustning. Notera om ni har avtal med en saneringsfirma.",
  },
  termometer: {
    title: "Kontroll av termometer",
    krav: "Mätutrustning ska visa rätt för att temperaturloggen ska gå att lita på.",
    rad: "Kontrollera termometern i isvatten – den ska visa ungefär 0 °C. Byt eller justera om den visar fel.",
  },
  allman: {
    title: "Egen kontrollpunkt",
    krav: "Egenkontrollen ska passa er verksamhet. Det är ni som ansvarar för att rutinerna räcker för de livsmedel ni hanterar.",
    rad: "Lägg till de punkter ni faktiskt kontrollerar – hellre få som görs varje gång än många som hoppas över.",
  },
};

export function selfcheckHelp(key: string | null | undefined): SelfcheckHelp {
  return (key ? SELFCHECK_HELP[key] : undefined) ?? SELFCHECK_HELP["allman"]!;
}

export type SelfcheckTemplatePoint = Pick<SelfcheckPoint, "name" | "kind" | "frequency" | "min_temp" | "max_temp" | "help_key">;

/** Färdig grundmall som verksamheten startar från och sedan anpassar. */
export const SELFCHECK_TEMPLATE: SelfcheckTemplatePoint[] = [
  { name: "Kyl", kind: "temp", frequency: "daily", min_temp: null, max_temp: 8, help_key: "kyl" },
  { name: "Frys", kind: "temp", frequency: "daily", min_temp: null, max_temp: -18, help_key: "frys" },
  { name: "Varmhållning", kind: "temp", frequency: "daily", min_temp: 60, max_temp: null, help_key: "varmhallning" },
  { name: "Rengöring av kök och redskap", kind: "check", frequency: "daily", min_temp: null, max_temp: null, help_key: "rengoring" },
  { name: "Personlig hygien och handtvätt", kind: "check", frequency: "daily", min_temp: null, max_temp: null, help_key: "hygien" },
  { name: "Diskmaskin – slutsköljning", kind: "temp", frequency: "weekly", min_temp: 80, max_temp: null, help_key: "disk" },
  { name: "Grundlig rengöring av kylar och golvbrunnar", kind: "check", frequency: "weekly", min_temp: null, max_temp: null, help_key: "rengoring" },
  { name: "Skadedjurskontroll", kind: "check", frequency: "monthly", min_temp: null, max_temp: null, help_key: "skadedjur" },
  { name: "Kontroll av termometer", kind: "check", frequency: "monthly", min_temp: null, max_temp: null, help_key: "termometer" },
  { name: "Varumottagning – kylvaror", kind: "temp", frequency: "as_needed", min_temp: null, max_temp: 8, help_key: "mottagning" },
  { name: "Nedkylning", kind: "temp", frequency: "as_needed", min_temp: null, max_temp: 8, help_key: "nedkylning" },
  { name: "Upphettning – kärntemperatur", kind: "temp", frequency: "as_needed", min_temp: 70, max_temp: null, help_key: "upphettning" },
];

/** Förval när kunden lägger till en egen punkt, t.ex. en extra kyl. */
export const SELFCHECK_PRESETS: { label: string; point: SelfcheckTemplatePoint }[] = [
  { label: "Kyl", point: { name: "Kyl 2", kind: "temp", frequency: "daily", min_temp: null, max_temp: 8, help_key: "kyl" } },
  { label: "Frys", point: { name: "Frys 2", kind: "temp", frequency: "daily", min_temp: null, max_temp: -18, help_key: "frys" } },
  { label: "Varmhållning", point: { name: "Varmhållning 2", kind: "temp", frequency: "daily", min_temp: 60, max_temp: null, help_key: "varmhallning" } },
  { label: "Rutin att bocka av", point: { name: "", kind: "check", frequency: "daily", min_temp: null, max_temp: null, help_key: "allman" } },
];

export const SELFCHECK_ACTIONS = [
  "Justerade temperaturen och mätte om",
  "Flyttade varorna till annan kyl eller frys",
  "Kasserade berörda varor",
  "Kontaktade service",
  "Åtgärdade direkt",
];

/** Tolkar "3,5", "+4", "-18" och "−18". Ger null för tomt eller orimligt värde. */
export function parseTemp(text: string): number | null {
  const cleaned = text.trim().replace(/\s|°|c/gi, "").replace("−", "-").replace(",", ".");
  if (!/^[+-]?\d{1,3}(\.\d)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= -60 && n <= 300 ? n : null;
}

export function formatTemp(n: number, opts: { ascii?: boolean } = {}): string {
  const abs = Math.abs(n).toLocaleString("sv-SE", { maximumFractionDigits: 1 }).replace(/\u2212|-/g, "");
  const sign = n < 0 ? (opts.ascii ? "-" : "−") : n > 0 ? "+" : "";
  return `${sign}${abs} °C`;
}

export function limitLabel(min: number | null, max: number | null, opts: { ascii?: boolean } = {}): string {
  if (min != null && max != null) return `${formatTemp(min, opts)} till ${formatTemp(max, opts)}`;
  if (min != null) return `minst ${formatTemp(min, opts)}`;
  if (max != null) return `högst ${formatTemp(max, opts)}`;
  return "";
}

/** Samma regel som databasen: inom gränsvärdena är godkänt, saknas gräns är allt godkänt. */
export function tempOk(value: number, min: number | null, max: number | null): boolean {
  return (min == null || value >= min) && (max == null || value <= max);
}

export type SelfcheckDraft = { value?: string; done?: boolean; notOk?: boolean; action?: string; note?: string };
export type SelfcheckEntry = { pointId: string; value: number | null; ok: boolean; action: string | null; note: string | null };

/** Gör om det ifyllda till rader att signera. Avvikelser utan åtgärd stoppas. */
export function buildEntries(points: SelfcheckPoint[], drafts: Record<string, SelfcheckDraft>):
  { entries: SelfcheckEntry[]; error: string | null } {
  const entries: SelfcheckEntry[] = [];
  for (const p of points) {
    const d = drafts[p.id];
    if (!d) continue;
    const action = d.action?.trim() || null;
    const note = d.note?.trim() || null;
    if (p.kind === "temp") {
      if (!d.value?.trim()) continue;
      const value = parseTemp(d.value);
      if (value == null) return { entries: [], error: `Kontrollera temperaturen för ${p.name}` };
      const ok = tempOk(value, p.min_temp, p.max_temp);
      if (!ok && !action) return { entries: [], error: `Ange vad ni gjorde åt ${p.name}` };
      entries.push({ pointId: p.id, value, ok, action: ok ? null : action, note });
    } else {
      if (!d.done && !d.notOk) continue;
      const ok = !d.notOk;
      if (!ok && !action) return { entries: [], error: `Ange vad ni gjorde åt ${p.name}` };
      entries.push({ pointId: p.id, value: null, ok, action: ok ? null : action, note });
    }
  }
  return { entries, error: null };
}

function iso(d: Date) { return d.toISOString().slice(0, 10); }
function utc(date: string) { return new Date(`${date}T12:00:00Z`); }

/** Perioden en kontroll gäller för: dagen, veckan (mån–sön) eller månaden. */
export function periodRange(frequency: SelfcheckFrequency, date: string): { from: string; to: string } {
  const d = utc(date);
  if (frequency === "weekly") {
    const offset = (d.getUTCDay() + 6) % 7;
    const from = new Date(d); from.setUTCDate(d.getUTCDate() - offset);
    const to = new Date(from); to.setUTCDate(from.getUTCDate() + 6);
    return { from: iso(from), to: iso(to) };
  }
  if (frequency === "monthly") {
    const from = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 12));
    const to = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 12));
    return { from: iso(from), to: iso(to) };
  }
  return { from: date, to: date };
}

export function monthRange(date: string) { return periodRange("monthly", date); }

/** Punkten gällde den dagen: skapad senast då och inte borttagen före. */
export function pointActiveOn(p: Pick<SelfcheckPoint, "created_at" | "archived_at">, date: string): boolean {
  if (p.created_at.slice(0, 10) > date) return false;
  return !p.archived_at || p.archived_at.slice(0, 10) > date;
}

/** Senaste signerade raden för punkten inom dess period. En ny signering ersätter aldrig den gamla – den läggs till. */
export function latestLog(point: SelfcheckPoint, logs: SelfcheckLog[], date: string): SelfcheckLog | null {
  const { from, to } = periodRange(point.frequency, date);
  let best: SelfcheckLog | null = null;
  for (const l of logs) {
    if (l.point_id !== point.id || l.log_date < from || l.log_date > to) continue;
    if (!best || l.signed_at > best.signed_at) best = l;
  }
  return best;
}

export type SelfcheckDayStatus = "none" | "partial" | "complete";

/** Dagens läge för de dagliga punkterna, plus om någon avvikelse signerats den dagen. */
export function dayStatus(points: SelfcheckPoint[], logs: SelfcheckLog[], date: string):
  { status: SelfcheckDayStatus; done: number; total: number; deviations: number } {
  const daily = points.filter((p) => p.frequency === "daily" && pointActiveOn(p, date));
  const done = daily.filter((p) => latestLog(p, logs, date)).length;
  const deviations = logs.filter((l) => l.log_date === date && !l.ok).length;
  const status: SelfcheckDayStatus = daily.length > 0 && done === daily.length ? "complete" : done > 0 || deviations > 0 ? "partial" : "none";
  return { status, done, total: daily.length, deviations };
}

/** Kvar att göra just nu: dagliga, veckovisa och månadsvisa punkter utan signering i sin period. */
export function remainingPoints(points: SelfcheckPoint[], logs: SelfcheckLog[], date: string): SelfcheckPoint[] {
  return points.filter((p) => p.frequency !== "as_needed" && pointActiveOn(p, date) && !latestLog(p, logs, date));
}

export function selfcheckEnabled(project: { site_brand?: string | null; selfcheck_enabled?: boolean | null } | null | undefined) {
  return project?.site_brand === "personalloggen" && project.selfcheck_enabled !== false;
}
