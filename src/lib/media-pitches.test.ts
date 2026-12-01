import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { scanText } from "./brand-risk.server";
import { MEDIA_PITCHES } from "./media-pitches";
import { mailtoHref } from "./scb-restaurants";

describe("branschmediamejl", () => {
  it("covers the seven outlets with a valid address and their own link", () => {
    assert.deepEqual(MEDIA_PITCHES.map((p) => p.id), ["husbyggaren", "byggvarlden", "byggindustrin", "fastighetstidningen", "forvaltarforum", "vvsforum", "elinstallatoren"]);
    for (const p of MEDIA_PITCHES) {
      assert.match(p.to, /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/, p.id);
      assert.ok(p.body.includes(p.link), p.id);
    }
    assert.ok(MEDIA_PITCHES[3]?.link.endsWith("/fastighetsbolag"));
  });
  it("names no other brands, offers or banned words", () => {
    for (const p of MEDIA_PITCHES) {
      const text = `${p.subject}. ${p.body}`;
      assert.deepEqual(scanText("byggliggaren", text).filter((f) => f.severity === "red").map((f) => f.match), [], p.id);
      assert.ok(!/id06|byggdagbok|billig|gratis|nya regler|ny lag/i.test(text), p.id);
    }
  });
  it("opens in the email app with recipient, subject and line breaks", () => {
    for (const p of MEDIA_PITCHES) {
      const href = mailtoHref(p.to, p);
      assert.ok(href.startsWith(`mailto:${encodeURIComponent(p.to)}?subject=`), p.id);
      assert.ok(href.includes("%0D%0A"), p.id);
    }
  });
});
