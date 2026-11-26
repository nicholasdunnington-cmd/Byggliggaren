import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BLOG_POSTS } from "./blog-posts";

// Byggliggaren har ett pris: 299 kr per månad och aktivt projekt (exkl. moms).
const MONTHLY_PRICE = /(\d[\d ]*)\s?(?:kr|kronor|SEK)\s?(?:\/\s?mån|per månad|i månaden)/gi;

function monthlyPrices(text: string): string[] {
  return [...text.matchAll(MONTHLY_PRICE)].map((m) => m[1].replace(/\s/g, ""));
}

describe("Byggliggarens pris", () => {
  it("guiderna anger bara 299 kr som månadspris", () => {
    for (const post of BLOG_POSTS) {
      const text = [post.title, post.excerpt, ...post.content.map((c) => c.text), ...(post.faq ?? []).flatMap((f) => [f.q, f.a])].join(" ");
      for (const price of monthlyPrices(text)) assert.equal(price, "299", `${post.slug}: ${price} kr/mån`);
    }
  });

  it("AI-informationen anger bara 299 kr och tilläggets 229 kr som månadspris", () => {
    const llms = readFileSync(new URL("../content/llms-byggliggaren.txt", import.meta.url), "utf8");
    const prices = monthlyPrices(llms);
    assert.ok(prices.length > 0);
    // 229 kr är det valfria tillägget, som alltid anges utöver personalliggarens 299 kr.
    for (const price of prices) assert.ok(price === "299" || price === "229", `${price} kr/mån`);
  });

  it("visar inga andra kampanjpriser i kronor", () => {
    for (const file of ["../lib/blog-cta.ts", "../routes/krav.tsx", "../routes/personalliggare-app.tsx"]) {
      const src = readFileSync(new URL(file, import.meta.url), "utf8");
      assert.doesNotMatch(src, /Från 239 kr/);
    }
  });
});
