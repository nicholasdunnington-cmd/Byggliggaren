import { EK_BLOG_POSTS } from "./entreprenadkoll-blog";

/** Search discovery for entreprenadkoll.se only; signed-in work pages and personal customer links stay out of search. */
export const EK_SITEMAP_PATHS = ["/", "/terms", "/gdpr", "/entreprenadkoll-handbok", "/blogg", ...EK_BLOG_POSTS.map(post => `/blogg/${post.slug}`)];

export const EK_ROBOTS = `User-agent: *
Allow: /
Allow: /api/public/facts.json
Disallow: /jobb
Disallow: /logga-in
Disallow: /a/
Disallow: /konto
Disallow: /login
Disallow: /admin
Disallow: /projects/
Disallow: /projekt
Disallow: /checkin/
Disallow: /api/
Disallow: /entreprenadkoll-utkast
Disallow: /hantverkaravtalet-utkast

Sitemap: https://entreprenadkoll.se/sitemap.xml
`;

export function ekSitemapXml(): string {
  const urls = EK_SITEMAP_PATHS.map((path) => `  <url><loc>https://entreprenadkoll.se${path}</loc><changefreq>${path === "/" ? "weekly" : "monthly"}</changefreq><priority>${path === "/" ? "1.0" : "0.4"}</priority></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
