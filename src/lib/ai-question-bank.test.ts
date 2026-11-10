import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { AI_QUESTIONS, aiEngineUrl, latestChecks, summarizeChecks, type AiCheck } from "./ai-question-bank";
import { BLOG_POSTS } from "./blog-posts";

const check = (question_id: string, engine: string, mentioned: boolean, checked_at: string): AiCheck => ({
  id: `${question_id}-${engine}-${checked_at}`,
  question_id,
  engine,
  mentioned,
  checked_at,
});

describe("AI-frågebank", () => {
  it("har 20 frågor med unika id:n", () => {
    assert.equal(AI_QUESTIONS.length, 20);
    assert.equal(new Set(AI_QUESTIONS.map((q) => q.id)).size, 20);
  });

  it("frågar utifrån behov, utan ID06 eller jämförelser", () => {
    for (const q of AI_QUESTIONS) assert.doesNotMatch(q.question, /id06|alternativ till|jämför/i);
  });

  it("länkar bloggfrågor till guider som finns", () => {
    const slugs = new Set(BLOG_POSTS.map((p) => p.slug));
    for (const q of AI_QUESTIONS.filter((q) => q.page.startsWith("/blogg/"))) {
      assert.ok(slugs.has(q.page.replace("/blogg/", "")), q.page);
    }
  });

  it("räknar bara den senaste kontrollen per fråga och tjänst", () => {
    const checks = [
      check("badrum", "chatgpt", false, "2026-10-01T10:00:00Z"),
      check("badrum", "chatgpt", true, "2026-11-01T10:00:00Z"),
      check("pris-digital", "chatgpt", false, "2026-11-02T10:00:00Z"),
      check("pris-digital", "claude", true, "2026-11-03T10:00:00Z"),
    ];
    assert.equal(latestChecks(checks, "chatgpt").get("badrum")?.mentioned, true);
    assert.deepEqual(summarizeChecks(checks, "chatgpt"), { total: 20, checked: 2, mentioned: 1 });
    assert.deepEqual(summarizeChecks(checks, "claude"), { total: 20, checked: 1, mentioned: 1 });
  });

  it("öppnar frågan förifylld i vald AI-tjänst", () => {
    assert.equal(aiEngineUrl("chatgpt", "Vad kostar?"), "https://chatgpt.com/?q=Vad%20kostar%3F");
    assert.equal(aiEngineUrl("claude", "a b"), "https://claude.ai/new?q=a%20b");
  });
});
