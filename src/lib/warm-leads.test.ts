import { describe, expect, it } from "vitest";
import { durationLabel, isWarmVisit, leadRefFromLocation, mergeVisits, summarizeVisit, tagLeadLinks } from "./warm-leads";

const REF = "3f2c1a9e-5b7d-4c21-9a10-0e6f7d8c9b1a";
const t0 = "2026-12-04T08:00:00.000Z";
const at = (sec: number) => new Date(new Date(t0).getTime() + sec * 1000).toISOString();
const time = (path: string, pageId: string, ms: number, sec: number) => ({ event_name: "page_time", path, ts: at(sec), meta: { page_id: pageId, active_ms: ms } });
const click = (path: string, sec: number) => ({ event_name: "click", path, ts: at(sec), meta: null });

describe("varma leads", () => {
  it("räknas först efter mer än en minut på sajten och när besökaren klickat runt", () => {
    const longButStill = summarizeVisit([time("/", "p1", 30_000, 30), time("/", "p1", 95_000, 95)], t0);
    expect(longButStill.activeMs).toBe(95_000);
    expect(isWarmVisit(longButStill)).toBe(false);

    const quickBrowse = summarizeVisit([time("/", "p1", 20_000, 20), time("/priser", "p2", 25_000, 50)], t0);
    expect(isWarmVisit(quickBrowse)).toBe(false);

    const twoPages = summarizeVisit([time("/", "p1", 40_000, 40), time("/priser", "p2", 25_000, 70)], t0);
    expect(twoPages).toMatchObject({ activeMs: 65_000, pages: ["/", "/priser"], clicks: 0 });
    expect(isWarmVisit(twoPages)).toBe(true);

    const onePageWithClick = summarizeVisit([time("/", "p1", 70_000, 70), click("/", 40)], t0);
    expect(isWarmVisit(onePageWithClick)).toBe(true);
  });

  it("räknar inte besök före mejlets länk och lägger ihop flera enheter", () => {
    const v = summarizeVisit([{ ...time("/gammal", "p0", 500_000, -3600) }, time("/", "p1", 10_000, 10)], t0);
    expect(v).toMatchObject({ activeMs: 10_000, pages: ["/"] });
    const merged = mergeVisits(v, summarizeVisit([time("/priser", "p9", 55_000, 600), click("/priser", 590)], t0));
    expect(merged).toMatchObject({ activeMs: 65_000, pages: ["/", "/priser"], clicks: 1, lastTs: at(600) });
    expect(isWarmVisit(merged)).toBe(true);
  });

  it("märker bara länkar till de egna sajterna, utan att förstöra adressen", () => {
    const body = "Läs mer:\nhttps://byggliggaren.com/fastighetsbolag\nEller https://restaurangboken.se/?utm_source=leads&utm_medium=email.\nKälla: https://www.skatteverket.se/personalliggare";
    const out = tagLeadLinks(body, REF);
    expect(out).toContain(`https://byggliggaren.com/fastighetsbolag?m=${REF}\n`);
    expect(out).toContain(`https://restaurangboken.se/?utm_source=leads&utm_medium=email&m=${REF}.\n`);
    expect(out).toContain("https://www.skatteverket.se/personalliggare");
    expect(out).not.toContain("skatteverket.se/personalliggare?m=");
    expect(tagLeadLinks(out, REF)).toBe(out);
    expect(tagLeadLinks("https://byggliggaren.com/start?t=abc#pris", REF)).toBe(`https://byggliggaren.com/start?t=abc&m=${REF}#pris`);
    expect(tagLeadLinks(body, "inte-ett-id")).toBe(body);
  });

  it("märker länkmålet men inte den synliga texten i HTML-mejlet", () => {
    const html = '<div><a href="https://byggliggaren.com/fastighetsbolag" style="color:#1a5fb4">byggliggaren.com/fastighetsbolag</a></div><a href="https://restaurangboken.se/?a=1&amp;b=2">x</a><a href="https://annan.se/">y</a>';
    const out = tagLeadLinks(html, REF, true);
    expect(out).toContain(`href="https://byggliggaren.com/fastighetsbolag?m=${REF}"`);
    expect(out).toContain(">byggliggaren.com/fastighetsbolag</a>");
    expect(out).toContain(`href="https://restaurangboken.se/?a=1&amp;b=2&amp;m=${REF}"`);
    expect(out).toContain('href="https://annan.se/"');
  });

  it("läser bara giltiga koder ur adressen", () => {
    expect(leadRefFromLocation("/fastighetsbolag", `?m=${REF}`)).toEqual({ kind: "m", value: REF });
    expect(leadRefFromLocation("/", "?m=123")).toBeNull();
    expect(leadRefFromLocation("/verkstad-start", "?t=0123456789abcdef0123456789abcdef")).toEqual({ kind: "t", value: "0123456789abcdef0123456789abcdef" });
    expect(leadRefFromLocation("/start", "?t=0123456789abcdef0123456789abcdef")).toEqual({ kind: "t", value: "0123456789abcdef0123456789abcdef" });
    expect(leadRefFromLocation("/priser", "?t=0123456789abcdef0123456789abcdef")).toBeNull();
  });

  it("visar tiden läsbart", () => {
    expect(durationLabel(200_000)).toBe("3 min 20 s");
    expect(durationLabel(120_000)).toBe("2 min");
    expect(durationLabel(45_000)).toBe("45 s");
  });
});
