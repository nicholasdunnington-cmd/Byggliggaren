import { describe, expect, it } from "vitest";
import { EK_ROBOTS, ekSitemapXml } from "./entreprenadkoll-seo";
import { EK_BLOG_POSTS } from "./entreprenadkoll-blog";

describe("Entreprenadkoll search discovery", () => {
  it("lists only entreprenadkoll.se pages in the sitemap", () => {
    const locs = [...ekSitemapXml().matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual(["https://entreprenadkoll.se/", "https://entreprenadkoll.se/terms", "https://entreprenadkoll.se/gdpr", "https://entreprenadkoll.se/entreprenadkoll-handbok", "https://entreprenadkoll.se/blogg", ...EK_BLOG_POSTS.map(post => `https://entreprenadkoll.se/blogg/${post.slug}`)]);
  });

  it("keeps signed-in pages and customer links out of search and names its own sitemap", () => {
    for (const rule of ["Disallow: /jobb", "Disallow: /logga-in", "Disallow: /a/"]) expect(EK_ROBOTS).toContain(rule);
    expect(EK_ROBOTS).toContain("Sitemap: https://entreprenadkoll.se/sitemap.xml");
    expect(EK_ROBOTS).not.toContain("byggliggaren");
  });
});
