import { describe, expect, it } from "vitest";
import {
  SELFCHECK_TEMPLATE, buildEntries, dayStatus, formatTemp, latestLog, limitLabel, parseTemp, periodRange,
  remainingPoints, selfcheckEnabled, selfcheckHelp, tempOk, type SelfcheckLog, type SelfcheckPoint,
} from "./selfcheck";

function point(id: string, over: Partial<SelfcheckPoint> = {}): SelfcheckPoint {
  return { id, name: id, kind: "temp", frequency: "daily", min_temp: null, max_temp: 8, help_key: "kyl", sort: 0, archived_at: null, created_at: "2026-11-01T08:00:00Z", ...over };
}
function log(point_id: string, log_date: string, over: Partial<SelfcheckLog> = {}): SelfcheckLog {
  return { id: `${point_id}-${log_date}-${over.signed_at ?? ""}`, point_id, log_date, value: 4, ok: true, limit_min: null, limit_max: 8, action: null, note: null, signed_by_name: "Anna", signed_at: `${log_date}T09:00:00Z`, ...over };
}

describe("gränsvärden", () => {
  it("kyl högst +8, frys högst −18, varmhållning minst +60", () => {
    expect(tempOk(8, null, 8)).toBe(true);
    expect(tempOk(8.1, null, 8)).toBe(false);
    expect(tempOk(-18, null, -18)).toBe(true);
    expect(tempOk(-17.5, null, -18)).toBe(false);
    expect(tempOk(60, 60, null)).toBe(true);
    expect(tempOk(59.9, 60, null)).toBe(false);
  });
  it("grundmallen har kyl, frys, varmhållning och diskmaskin med rätt riktvärden", () => {
    const by = (n: string) => SELFCHECK_TEMPLATE.find((p) => p.name.startsWith(n))!;
    expect(by("Kyl").max_temp).toBe(8);
    expect(by("Frys").max_temp).toBe(-18);
    expect(by("Varmhållning").min_temp).toBe(60);
    expect(by("Diskmaskin").min_temp).toBe(80);
  });
  it("varje punkt i mallen har en förklaring bakom frågetecknet", () => {
    for (const p of SELFCHECK_TEMPLATE) expect(selfcheckHelp(p.help_key).krav.length).toBeGreaterThan(20);
    expect(selfcheckHelp(null).title).toBe("Egen kontrollpunkt");
  });
});

describe("temperaturinmatning", () => {
  it("tolkar svenska decimaler och minustecken", () => {
    expect(parseTemp("3,5")).toBe(3.5);
    expect(parseTemp("+4")).toBe(4);
    expect(parseTemp("-18")).toBe(-18);
    expect(parseTemp("−18,5 °C")).toBe(-18.5);
    expect(parseTemp("varmt")).toBeNull();
    expect(parseTemp("999")).toBeNull();
  });
  it("skriver ut med tecken och enhet", () => {
    expect(formatTemp(3.5)).toBe("+3,5 °C");
    expect(formatTemp(-18)).toBe("−18 °C");
    expect(formatTemp(-18, { ascii: true })).toBe("-18 °C");
    expect(limitLabel(null, 8)).toBe("högst +8 °C");
    expect(limitLabel(60, null)).toBe("minst +60 °C");
  });
});

describe("signering", () => {
  const kyl = point("kyl");
  const stad = point("stad", { kind: "check", max_temp: null });
  it("godkänt värde signeras utan åtgärd", () => {
    expect(buildEntries([kyl], { kyl: { value: "4,5" } })).toEqual({ entries: [{ pointId: "kyl", value: 4.5, ok: true, action: null, note: null }], error: null });
  });
  it("avvikelse kräver att åtgärden anges", () => {
    expect(buildEntries([kyl], { kyl: { value: "9,2" } }).error).toBe("Ange vad ni gjorde åt kyl");
    const res = buildEntries([kyl], { kyl: { value: "9,2", action: " Kasserade berörda varor " } });
    expect(res.entries[0]).toMatchObject({ ok: false, action: "Kasserade berörda varor" });
  });
  it("tomma rader signeras inte och rutiner kan bockas av", () => {
    expect(buildEntries([kyl, stad], { kyl: { value: " " }, stad: { done: true } }).entries).toEqual([{ pointId: "stad", value: null, ok: true, action: null, note: null }]);
  });
  it("rutin som inte är okej kräver åtgärd", () => {
    expect(buildEntries([stad], { stad: { notOk: true } }).error).toBe("Ange vad ni gjorde åt stad");
  });
});

describe("perioder och status", () => {
  it("vecka räknas måndag till söndag, månad hela månaden", () => {
    expect(periodRange("weekly", "2026-11-28")).toEqual({ from: "2026-11-23", to: "2026-11-29" });
    expect(periodRange("monthly", "2026-02-10")).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(periodRange("daily", "2026-11-28")).toEqual({ from: "2026-11-28", to: "2026-11-28" });
  });
  it("veckopunkt räknas som gjord hela veckan, dagspunkt bara samma dag", () => {
    const vecka = point("disk", { frequency: "weekly" });
    const dag = point("kyl");
    const logs = [log("disk", "2026-11-24"), log("kyl", "2026-11-24")];
    expect(latestLog(vecka, logs, "2026-11-28")).not.toBeNull();
    expect(latestLog(dag, logs, "2026-11-28")).toBeNull();
    expect(remainingPoints([vecka, dag], logs, "2026-11-28").map((p) => p.id)).toEqual(["kyl"]);
  });
  it("senaste signeringen gäller, den tidigare finns kvar i loggen", () => {
    const kyl = point("kyl");
    const logs = [log("kyl", "2026-11-28", { value: 9, ok: false, action: "Mätte om" }), log("kyl", "2026-11-28", { value: 5, signed_at: "2026-11-28T10:00:00Z" })];
    expect(latestLog(kyl, logs, "2026-11-28")?.value).toBe(5);
    expect(dayStatus([kyl], logs, "2026-11-28")).toEqual({ status: "complete", done: 1, total: 1, deviations: 1 });
  });
  it("dag utan alla dagliga punkter är inte klar; vid behov-punkter räknas inte", () => {
    const pts = [point("kyl"), point("frys"), point("leverans", { frequency: "as_needed" })];
    expect(dayStatus(pts, [log("kyl", "2026-11-28")], "2026-11-28").status).toBe("partial");
    expect(dayStatus(pts, [], "2026-11-28").status).toBe("none");
    expect(dayStatus(pts, [log("kyl", "2026-11-28"), log("frys", "2026-11-28")], "2026-11-28").status).toBe("complete");
  });
  it("punkt som lagts till senare krävs inte bakåt i tiden", () => {
    const ny = point("kyl2", { created_at: "2026-11-20T08:00:00Z" });
    expect(dayStatus([ny], [], "2026-11-10").total).toBe(0);
    expect(dayStatus([ny], [], "2026-11-21").total).toBe(1);
  });
});

describe("endast Restaurangboken", () => {
  it("är på som standard för Restaurangboken och aldrig för andra varumärken", () => {
    expect(selfcheckEnabled({ site_brand: "personalloggen" })).toBe(true);
    expect(selfcheckEnabled({ site_brand: "personalloggen", selfcheck_enabled: false })).toBe(false);
    expect(selfcheckEnabled({ site_brand: "byggliggaren", selfcheck_enabled: true })).toBe(false);
    expect(selfcheckEnabled({ site_brand: "pizza", selfcheck_enabled: true })).toBe(false);
  });
});
