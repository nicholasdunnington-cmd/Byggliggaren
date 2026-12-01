/**
 * Contextual in-article links for Byggliggaren blog posts.
 *
 * Every post (static or auto-generated) ends with one body paragraph that
 * points to the page we want to rank for each main keyword, using a
 * descriptive anchor instead of "läs mer". The choice depends on the post's
 * topic so the links stay relevant to what the reader just read.
 *
 * One owning page per keyword: link text naming a keyword points at its
 * owner below, never at a sibling page, so the pages do not compete.
 */

export type KeywordLink = { href: string; anchor: string };

type PostLike = { slug: string; title: string; keywords?: string[] };

export const HOME_LINK: KeywordLink = { href: "/", anchor: "personalliggare" };
export const BYGG_LINK: KeywordLink = { href: "/personalliggare-bygg", anchor: "personalliggare bygg" };
export const ELEKTRONISK_LINK: KeywordLink = { href: "/elektronisk-personalliggare", anchor: "elektronisk personalliggare" };
export const DIGITAL_LINK: KeywordLink = { href: "/digital-personalliggare", anchor: "digital personalliggare med QR-kod" };
export const APP_LINK: KeywordLink = { href: "/personalliggare-app", anchor: "personalliggare som app" };
export const TEST_LINK: KeywordLink = { href: "/behover-jag-personalliggare", anchor: "Gör snabbtestet: behöver jag personalliggare?" };

function topicText(post: PostLike) {
  return [post.slug, post.title, ...(post.keywords ?? [])].join(" ").toLowerCase();
}

const APP_RE = /\bapp\b|app-|mobil/;
const DIGITAL_RE = /qr|digital|e-liggare|eliggare|kortläsare|kortlasare|pappers|elektronisk/;
const VEHICLE_RE = /bilverkstad|däckverkstad|dackverkstad|fordonsservice|verkstad/;
const RULES_RE = /vad-ar|vad är|behöver|behover|krav|regler|när |nar-|obligatorisk|enmans|privat|badrum|brf|ansvar|kontroll|avgift|böter|boter|omfattas|undantag|måste|maste/;

/** Links for the closing paragraph, in reading order, never pointing at the post itself. */
export function blogKeywordLinks(post: PostLike): KeywordLink[] {
  const t = topicText(post);
  const links: KeywordLink[] = [HOME_LINK];
  if (!VEHICLE_RE.test(t)) links.push(BYGG_LINK, ELEKTRONISK_LINK);
  if (APP_RE.test(t)) links.push(APP_LINK);
  if (DIGITAL_RE.test(t) || VEHICLE_RE.test(t) || !APP_RE.test(t)) links.push(DIGITAL_LINK);
  if (RULES_RE.test(t)) links.push(TEST_LINK);
  const own = `/blogg/${post.slug}`;
  return links.filter((l) => l.href !== own);
}

const md = (l: KeywordLink) => `[${l.anchor}](${l.href})`;

/** The closing paragraph as inline-markdown text, rendered like any other body paragraph. */
export function blogKeywordParagraph(post: PostLike): string {
  const links = blogKeywordLinks(post);
  const has = (l: KeywordLink) => links.includes(l);
  const parts: string[] = [
    `Byggliggaren är en enkel ${md(HOME_LINK)} där personalen checkar in med mobilen, för 299 kr per projekt och månad exkl. moms.`,
  ];
  const more: string[] = [];
  if (has(BYGG_LINK)) more.push(`regler och pris för ${md(BYGG_LINK)}`);
  if (has(ELEKTRONISK_LINK)) more.push(`vad som krävs av en ${md(ELEKTRONISK_LINK)}`);
  if (has(DIGITAL_LINK)) more.push(`hur en ${md(DIGITAL_LINK)} fungerar`);
  if (has(APP_LINK)) more.push(`hur du använder vår ${md(APP_LINK)}`);
  if (more.length) {
    const list = more.length > 1 ? `${more.slice(0, -1).join(", ")} och ${more[more.length - 1]}` : more[0];
    parts.push(`Läs om ${list}.`);
  }
  if (has(TEST_LINK)) parts.push(`Osäker på om kravet gäller dig? ${md(TEST_LINK)}`);
  return parts.join(" ");
}

/**
 * Where a removed or blocked post's URL should permanently redirect: the page
 * covering the same topic, so rankings the old URL earned move to it instead
 * of landing on the start page.
 */
export function removedPostTarget(slug: string): string {
  const t = slug.toLowerCase();
  if (/(^|-)app(-|$)|mobil/.test(t)) return APP_LINK.href;
  if (VEHICLE_RE.test(t)) return "/personalliggare-for/fordonsservice";
  if (DIGITAL_RE.test(t)) return DIGITAL_LINK.href;
  if (/bygg/.test(t)) return BYGG_LINK.href;
  return HOME_LINK.href;
}
