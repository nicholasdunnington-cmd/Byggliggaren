import { describe, expect, it } from "vitest";
import { EK_BLOG_POSTS, EK_BLOG_SOURCES, ekBlogHead, getEkBlogPost } from "./entreprenadkoll-blog";
import { scanText } from "./brand-risk.server";

describe("Entreprenadkoll editorial launch guides", () => {
  it("rejects known competing brands and disparaging comparisons in all launch copy", () => {
    for (const post of EK_BLOG_POSTS) {
      const text = [post.title, post.excerpt, ...post.sections.flatMap(section => [section.title, section.text])].join(" ");
      expect(scanText("byggliggaren", text).filter(finding => finding.category === "brands")).toEqual([]);
    }
  });
  it("uses only official external sources, never a distributed original PDF", () => {
    for (const source of Object.values(EK_BLOG_SOURCES)) {
      expect(new URL(source.url).hostname).toMatch(/(^|\.)(konsumentverket|skatteverket)\.se$/);
      expect(source.url).not.toMatch(/\.pdf($|\?)/);
    }
  });
  it("does not fall back to another site's article for unknown slugs", () => {
    expect(getEkBlogPost("elektronisk-personalliggare")).toBeUndefined();
    for (const post of EK_BLOG_POSTS) expect(getEkBlogPost(post.slug)).toBe(post);
  });
  it("gives each post its own Entreprenadkoll canonical and article metadata", () => {
    for (const post of EK_BLOG_POSTS) {
      const head = ekBlogHead(post);
      expect(head.links).toEqual([{ rel: "canonical", href: `https://entreprenadkoll.se/blogg/${post.slug}` }]);
      expect(head.meta).toContainEqual({ property: "og:type", content: "article" });
    }
  });
});