import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildNoticeHistory, decideNotice, EMPTY_HISTORY } from "./notice-rules";
import { DEFAULT_NOTICE_SETTINGS, normalizeNoticeSettings, noticeForSite, noticeOnForSite, patchNoticeSite, setNoticeSiteEnabled, type NoticeCommon } from "./notice-settings";

const NOW = new Date("2026-11-25T10:00:00Z");
const base: NoticeCommon = {
  enabled: true,
  sites: { byggliggaren: true, personalloggen: false, entreprenadkoll: false, pizza: false },
  platform: "both",
  starts_on: null,
  ends_on: null,
  later_days: 2,
  optout_days: 0,
  max_shows: 0,
};
const done = { afterCta: "done" as const };
const hist = (event: "cta" | "later" | "dismiss" | "optout", daysAgo: number, shown = 1) => ({
  shown,
  last: { event, ts: new Date(NOW.getTime() - daysAgo * 86_400_000).toISOString() },
});

describe("decideNotice", () => {
  it("hides a popup on a site where it is switched off", () => {
    assert.equal(decideNotice(done, base, "pizza", EMPTY_HISTORY, NOW).show, false);
    assert.equal(decideNotice(done, base, "byggliggaren", EMPTY_HISTORY, NOW).show, true);
  });
  it("only shows inside the chosen period", () => {
    const cfg = { ...base, starts_on: "2026-11-20", ends_on: "2026-12-04" };
    assert.equal(decideNotice(done, cfg, "byggliggaren", EMPTY_HISTORY, new Date("2026-11-19T12:00:00Z")).show, false);
    assert.equal(decideNotice(done, cfg, "byggliggaren", EMPTY_HISTORY, new Date("2026-12-04T20:00:00Z")).show, true);
    assert.equal(decideNotice(done, cfg, "byggliggaren", EMPTY_HISTORY, new Date("2026-12-05T08:00:00Z")).show, false);
  });
  it("'Påminn mig senare' waits the configured number of days", () => {
    assert.equal(decideNotice(done, base, "byggliggaren", hist("later", 1), NOW).show, false);
    assert.equal(decideNotice(done, base, "byggliggaren", hist("later", 3), NOW).show, true);
  });
  it("closing with the cross counts as 'Påminn mig senare'", () => {
    assert.equal(decideNotice(done, base, "byggliggaren", hist("dismiss", 1), NOW).show, false);
  });
  it("'Ej intresserad' with 0 days never shows again", () => {
    assert.equal(decideNotice(done, base, "byggliggaren", hist("optout", 400), NOW).show, false);
  });
  it("'Ej intresserad' with days shows again after that time", () => {
    const cfg = { ...base, optout_days: 30 };
    assert.equal(decideNotice(done, cfg, "byggliggaren", hist("optout", 29), NOW).show, false);
    assert.equal(decideNotice(done, cfg, "byggliggaren", hist("optout", 31), NOW).show, true);
  });
  it("stops after the maximum number of showings", () => {
    const cfg = { ...base, max_shows: 3 };
    assert.equal(decideNotice(done, cfg, "byggliggaren", { shown: 3, last: null }, NOW).show, false);
    assert.equal(decideNotice(done, cfg, "byggliggaren", { shown: 2, last: null }, NOW).show, true);
  });
  it("news is done after the button click, action notices come back", () => {
    assert.equal(decideNotice(done, base, "byggliggaren", hist("cta", 10), NOW).show, false);
    assert.equal(decideNotice({ afterCta: "later" }, base, "byggliggaren", hist("cta", 10), NOW).show, true);
  });
});

describe("buildNoticeHistory", () => {
  it("counts showings and keeps the latest answer", () => {
    const h = buildNoticeHistory([
      { notice_id: "ue_check", event: "shown", ts: "2026-11-21T08:00:00Z" },
      { notice_id: "ue_check", event: "optout", ts: "2026-11-22T08:00:00Z" },
      { notice_id: "ue_check", event: "later", ts: "2026-11-21T08:01:00Z" },
      { notice_id: "ue_check", event: "shown", ts: "2026-11-22T07:59:00Z" },
    ]).get("ue_check")!;
    assert.equal(h.shown, 2);
    assert.equal(h.last?.event, "optout");
  });
});

describe("UE-kontrollens lansering", () => {
  it("runs on Byggliggaren only for two weeks, at most three times", () => {
    const ue = DEFAULT_NOTICE_SETTINGS.ue_check;
    assert.deepEqual(ue.sites, { byggliggaren: true, personalloggen: false, entreprenadkoll: false, pizza: false });
    assert.equal(ue.starts_on, "2026-11-20");
    assert.equal(ue.ends_on, "2026-12-04");
    assert.equal(ue.max_shows, 3);
  });
  it("cannot be switched on for the restaurant or pizza sites", () => {
    const s = normalizeNoticeSettings({ ue_check: { sites: { byggliggaren: true, personalloggen: true, pizza: true } } });
    assert.deepEqual(s.ue_check.sites, { byggliggaren: true, personalloggen: false, entreprenadkoll: false, pizza: false });
  });
});

describe("webb, app och utgångna popuper", () => {
  it("visar en popup bara på vald plats", () => {
    const appOnly = { ...base, platform: "app" as const };
    assert.equal(decideNotice(done, appOnly, "byggliggaren", EMPTY_HISTORY, NOW, "app").show, true);
    assert.equal(decideNotice(done, appOnly, "byggliggaren", EMPTY_HISTORY, NOW, "web").show, false);
    const webOnly = { ...base, platform: "web" as const };
    assert.equal(decideNotice(done, webOnly, "byggliggaren", EMPTY_HISTORY, NOW, "app").show, false);
    assert.equal(decideNotice(done, base, "byggliggaren", EMPTY_HISTORY, NOW, "app").show, true);
    assert.equal(decideNotice(done, base, "byggliggaren", EMPTY_HISTORY, NOW, "web").show, true);
  });
  it("kan aldrig slå på de fyra utgångna popuperna igen", () => {
    const on = { enabled: true, sites: { byggliggaren: true, personalloggen: true, pizza: true } };
    const s = normalizeNoticeSettings({ ue_check: on, welcome: on, price_hike: on, install_app: on });
    for (const id of ["ue_check", "welcome", "price_hike", "install_app"] as const) assert.equal(s[id].enabled, false);
  });
  it("visar aldrig något på Pizzaregistret och behåller sparade val utan platsuppgift som Båda", () => {
    const s = normalizeNoticeSettings({ compliance: { enabled: true, sites: { byggliggaren: true, personalloggen: true, pizza: true } } });
    assert.equal(s.compliance.sites.pizza, false);
    assert.equal(s.compliance.sites.personalloggen, true);
    assert.equal(s.compliance.platform, "both");
  });
  it("styr e-postpåminnelsen på alla tre sajter och butikstipset bara i Byggliggarens webbapp", () => {
    const d = DEFAULT_NOTICE_SETTINGS;
    for (const site of ["byggliggaren", "personalloggen", "entreprenadkoll"] as const) assert.equal(decideNotice(done, d.contact_reminder, site, EMPTY_HISTORY, NOW, "app").show, true);
    assert.equal(decideNotice(done, d.store_notice, "byggliggaren", EMPTY_HISTORY, NOW, "web").show, true);
    assert.equal(decideNotice(done, d.store_notice, "personalloggen", EMPTY_HISTORY, NOW, "web").show, false);
    assert.equal(normalizeNoticeSettings({ store_notice: { platform: "app" } }).store_notice.platform, "web");
    assert.equal(normalizeNoticeSettings({ contact_reminder: { enabled: false } }).contact_reminder.enabled, false);
  });
});

describe("egna inställningar per sajt", () => {
  it("ändrar bara den valda sajten", () => {
    const d = DEFAULT_NOTICE_SETTINGS;
    const s = { ...d, compliance: patchNoticeSite(d.compliance, "personalloggen", { platform: "app", later_days: 10, min_days_since_payment: 5 }) };
    const r = noticeForSite(s, "compliance", "personalloggen");
    assert.equal(r.platform, "app");
    assert.equal(r.later_days, 10);
    assert.equal(r.min_days_since_payment, 5);
    const b = noticeForSite(s, "compliance", "byggliggaren");
    assert.equal(b.platform, "both");
    assert.equal(b.later_days, d.compliance.later_days);
    assert.equal(b.min_days_since_payment, d.compliance.min_days_since_payment);
    assert.equal(decideNotice(done, r, "personalloggen", EMPTY_HISTORY, NOW, "web").show, false);
    assert.equal(decideNotice(done, b, "byggliggaren", EMPTY_HISTORY, NOW, "web").show, true);
  });
  it("behåller sajtens egna värden när inställningarna sparas och läses igen", () => {
    const s = normalizeNoticeSettings({ review: { per_site: { byggliggaren: { ends_on: "2027-01-31", min_days: 40, threshold_hours: 3 }, pizza: { later_days: 1 }, entreprenadkoll: { later_days: 1 } } } });
    assert.deepEqual(s.review.per_site, { byggliggaren: { ends_on: "2027-01-31", min_days: 40 } });
    assert.equal(noticeForSite(s, "review", "byggliggaren").min_days, 40);
    assert.equal(noticeForSite(s, "review", "personalloggen").min_days, DEFAULT_NOTICE_SETTINGS.review.min_days);
  });
  it("låter inte butikstipset byta plats per sajt", () => {
    const s = normalizeNoticeSettings({ store_notice: { per_site: { byggliggaren: { platform: "app" } } } });
    assert.equal(noticeForSite(s, "store_notice", "byggliggaren").platform, "web");
  });
  it("slår av och på en sajt utan att röra de andra", () => {
    const d = DEFAULT_NOTICE_SETTINGS.compliance;
    const off = setNoticeSiteEnabled(d, "personalloggen", false);
    assert.equal(noticeOnForSite(off, "personalloggen"), false);
    assert.equal(noticeOnForSite(off, "byggliggaren"), true);
    const allOff = { ...d, enabled: false };
    const on = setNoticeSiteEnabled(allOff, "personalloggen", true);
    assert.equal(noticeOnForSite(on, "personalloggen"), true);
    assert.equal(noticeOnForSite(on, "byggliggaren"), false);
  });
  it("styr besökspopupen per sajt och låter äldre sparade val gälla alla sajter", () => {
    const old = normalizeNoticeSettings({ coupon: { enabled: true } });
    assert.equal(noticeOnForSite(old.coupon, "byggliggaren"), true);
    assert.equal(noticeOnForSite(old.coupon, "personalloggen"), true);
    const s = { ...old, coupon: setNoticeSiteEnabled(old.coupon, "personalloggen", false) };
    assert.equal(noticeOnForSite(normalizeNoticeSettings(s).coupon, "personalloggen"), false);
    assert.equal(noticeOnForSite(normalizeNoticeSettings(s).coupon, "byggliggaren"), true);
    assert.equal(noticeOnForSite(normalizeNoticeSettings({ coupon: { enabled: false } }).coupon, "byggliggaren"), false);
  });
});
