import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { scanText } from "./brand-risk.server";
import { RESTAURANT_GUIDES } from "./restaurant-guides";
import { RESTAURANT_TOPICS } from "./restaurant-topics";
import { LOGGEN_FAQ } from "../data/personalloggen-landing-faq";
import { loggenHead } from "./personalloggen-landing-head";
import { RESTAURANT_AD_BRAND_NEGATIVES, RESTAURANT_AD_DESCRIPTIONS, RESTAURANT_AD_HEADLINES, RESTAURANT_AD_KEYWORDS, RESTAURANT_AD_NEGATIVES } from "./restaurant-ad-copy.server";

const red = (text: string) => scanText("restaurangboken", text).filter((f) => f.severity === "red").map((f) => `${f.label}: ${f.match}`);

describe("Restaurangboken copy guard", () => {
  it("guides contain no competitor brands, disparagement or false claims", () => {
    for (const g of RESTAURANT_GUIDES) assert.deepEqual(red([g.title, g.excerpt, ...g.content.map((c) => c.text)].join(". ")), [], g.slug);
  });
  it("topic pages and FAQ are clean", () => {
    for (const t of Object.values(RESTAURANT_TOPICS)) assert.deepEqual(red([t.title, t.description, t.intro, ...t.sections.map((s) => `${s.heading}. ${s.text}`)].join(". ")), []);
    assert.deepEqual(red(LOGGEN_FAQ.map((f) => `${f.q} ${f.a}`).join(". ")), []);
  });
  it("landing title stays within 60 characters and description within 160", () => {
    const meta = loggenHead.meta as { title?: string; name?: string; content?: string }[];
    assert.ok((meta.find((m) => m.title)?.title ?? "").length <= 60);
    assert.ok((meta.find((m) => m.name === "description")?.content ?? "").length <= 160);
  });
  it("ad texts are clean and within Google limits", () => {
    assert.deepEqual(red([...RESTAURANT_AD_HEADLINES, ...RESTAURANT_AD_DESCRIPTIONS].join(". ")), []);
    for (const h of RESTAURANT_AD_HEADLINES) assert.ok(h.length <= 30, h);
    for (const d of RESTAURANT_AD_DESCRIPTIONS) assert.ok(d.length <= 90, d);
  });
  it("never bids on another company's brand and keeps it as a negative", () => {
    for (const k of RESTAURANT_AD_KEYWORDS) assert.deepEqual(red(k.text), [], k.text);
    for (const b of RESTAURANT_AD_BRAND_NEGATIVES) assert.ok(RESTAURANT_AD_NEGATIVES.includes(b));
    for (const k of RESTAURANT_AD_KEYWORDS) for (const n of RESTAURANT_AD_NEGATIVES) assert.ok(!k.text.split(" ").includes(n), `${n} blocks ${k.text}`);
  });
});
