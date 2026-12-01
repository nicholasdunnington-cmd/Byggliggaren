import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { blogKeywordLinks, blogKeywordParagraph, removedPostTarget } from "./blog-keyword-links";
import { BLOG_POSTS } from "./blog-posts";

const hrefs = (p: Parameters<typeof blogKeywordLinks>[0]) => blogKeywordLinks(p).map((l) => l.href);

describe("internlänkar i blogginlägg", () => {
  it("varje inlägg länkar till startsidan med ankartexten personalliggare", () => {
    const text = blogKeywordParagraph({ slug: "x", title: "Hur länge måste personalliggaren sparas?" });
    assert.match(text, /\[personalliggare\]\(\/\)/);
  });
  it("byggmål länkar till /personalliggare-bygg med beskrivande ankartext", () => {
    const text = blogKeywordParagraph({ slug: "byggherre-ansvar", title: "Byggherrens ansvar" });
    assert.match(text, /\[personalliggare bygg\]\(\/personalliggare-bygg\)/);
    assert.match(text, /\[elektronisk personalliggare\]\(\/elektronisk-personalliggare\)/);
  });
  it("länktext med elektronisk eller digital pekar aldrig på byggsidan", () => {
    const wrong = [...JSON.stringify(BLOG_POSTS).matchAll(/\[([^[\]]+)\]\(\/personalliggare-bygg\)/g)]
      .map((m) => m[1] ?? "")
      .filter((a) => /elektronisk|digital/i.test(a));
    assert.deepEqual(wrong, []);
  });
  it("app-inlägg länkar till /personalliggare-app", () => {
    assert.ok(hrefs({ slug: "personalliggare-app-branschguide", title: "Personalliggare-app" }).includes("/personalliggare-app"));
  });
  it("QR-inlägg länkar till /digital-personalliggare med QR-ankartext", () => {
    const text = blogKeywordParagraph({ slug: "qr-incheckning-bygg", title: "QR-incheckning på bygget" });
    assert.match(text, /\[digital personalliggare med QR-kod\]\(\/digital-personalliggare\)/);
  });
  it("regelinlägg får snabbtestet", () => {
    assert.ok(hrefs({ slug: "vad-ar-personalliggare-komplett-guide-2026", title: "Vad är personalliggare?" }).includes("/behover-jag-personalliggare"));
  });
  it("verkstadsinlägg länkar inte till byggsidan", () => {
    const h = hrefs({ slug: "personalliggare-bilverkstad-utan-kortlasare", title: "Personalliggare för bilverkstad" });
    assert.ok(!h.includes("/personalliggare-bygg"));
    assert.ok(h.includes("/digital-personalliggare"));
  });
  it("borttaget app-inlägg skickas till appsidan", () => {
    assert.equal(removedPostTarget("app-for-personalliggare-bygg-allt-du-behover-veta-2026"), "/personalliggare-app");
  });
  it("borttagen guide om elektronisk personalliggare skickas till digitalsidan", () => {
    assert.equal(removedPostTarget("elektronisk-personalliggare-for-byggbranschen-en-guide"), "/digital-personalliggare");
  });
  it("okänt borttaget inlägg skickas till startsidan", () => {
    assert.equal(removedPostTarget("nyheter-hosten"), "/");
  });
});
