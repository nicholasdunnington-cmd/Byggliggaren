/**
 * Contextual closing links for Restaurangboken blog posts (static guides and
 * auto-generated posts). Each post ends with one paragraph that points to the
 * topic page we want to rank for each keyword, using that page's keyword
 * anchor, so ranking signals gather on one page per keyword.
 */
import { RESTAURANT_TOPICS, type RestaurantTopicKey } from "./restaurant-topics";

type PostLike = { slug: string; title: string; keywords?: string[] };

const OB_RE = /\bob\b|ob-|lön|lone|kväll|kvall|helg|natt|tidrapport|arbetad tid/;
const CLOCK_RE = /stämpel|stampel|incheck|tidrapport|arbetad tid|tid\b/;
const TEMPLATE_RE = /schema|bemanning/;
const TIMEREPORT_RE = /tidrapport|arbetad tid|löneunderlag|loneunderlag/;
const PLANNING_RE = /schema|bemanning|planer/;

const md = (key: RestaurantTopicKey) => `[${RESTAURANT_TOPICS[key].anchor}](${RESTAURANT_TOPICS[key].path})`;

/** Topic pages linked from a post, in reading order. Ledger and schedule are always included. */
export function restaurantGuideLinks(post: PostLike): RestaurantTopicKey[] {
  const t = [post.slug, post.title, ...(post.keywords ?? [])].join(" ").toLowerCase();
  const keys: RestaurantTopicKey[] = ["ledger", "schedule"];
  if (OB_RE.test(t)) keys.push("ob");
  if (CLOCK_RE.test(t)) keys.push("clock");
  if (TIMEREPORT_RE.test(t)) keys.push("timereport");
  if (PLANNING_RE.test(t)) keys.push("planning");
  if (TEMPLATE_RE.test(t)) keys.push("template");
  return keys;
}

/** The closing paragraph as inline markdown, rendered like any other body paragraph. */
export function restaurantGuideParagraph(post: PostLike): string {
  const keys = restaurantGuideLinks(post);
  const extra = keys.filter((k) => k !== "ledger" && k !== "schedule").map(md);
  const parts = [
    `Restaurangboken samlar ${md("ledger")} och ${md("schedule")} i samma tjänst. Personalen checkar in med QR-kod i mobilen och första månaden är gratis.`,
  ];
  if (extra.length) {
    const list = extra.length > 1 ? `${extra.slice(0, -1).join(", ")} och ${extra[extra.length - 1]}` : extra[0];
    parts.push(`Läs också om ${list}.`);
  }
  return parts.join(" ");
}
