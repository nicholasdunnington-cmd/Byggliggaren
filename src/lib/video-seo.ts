import constructionFilm from "@/assets/byggliggaren-kom-igang-60s.mp4.asset.json";
import constructionPoster from "@/assets/kom-igang-film-poster.webp.asset.json";
import restaurantFilm from "@/assets/restaurangboken-introduktion-60s-v5.mp4.asset.json";
import restaurantPoster from "@/assets/restaurangboken-film-poster-v4.jpg.asset.json";
import type { SiteBrand } from "./site-brand";

/** One source for the existing players' metadata; no video claims on pages without a player. */
export function videoMetadata(site: SiteBrand, path: string) {
  if (site === "pizza" || (path !== "/" && !(site === "byggliggaren" && path === "/funktion"))) return null;
  const restaurant = site === "personalloggen";
  const origin = restaurant ? "https://restaurangboken.se" : "https://byggliggaren.com";
  const film = restaurant ? restaurantFilm : constructionFilm;
  const poster = restaurant ? restaurantPoster : constructionPoster;
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    "@id": `${origin}/#introduction-video`,
    name: restaurant ? "Restaurangboken på 60 sekunder" : "Så kommer du igång med Byggliggaren – på 60 sekunder",
    description: restaurant
      ? "Se hur schema, stämpling och egenkontroll förenklar vardagen – och välj vilka delar ni använder."
      : "Från projekt och QR-skylt till incheckning och underlag vid kontroll.",
    thumbnailUrl: [new URL(poster.url, origin).href],
    contentUrl: new URL(film.url, origin).href,
    uploadDate: film.created_at,
    duration: "PT1M",
    inLanguage: "sv-SE",
    url: `${origin}${path}`,
    publisher: { "@type": "Organization", name: restaurant ? "Restaurangboken" : "Byggliggaren" },
  };
}

export function videoHeadScripts(site: SiteBrand, path: string) {
  const metadata = videoMetadata(site, path);
  return metadata ? [{ type: "application/ld+json", children: JSON.stringify(metadata) }] : [];
}

export function escapeVideoXml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

export function videoSitemapEntry(site: SiteBrand, path: string) {
  const video = videoMetadata(site, path);
  if (!video) return "";
  return `<video:video><video:thumbnail_loc>${escapeVideoXml(video.thumbnailUrl[0] ?? "")}</video:thumbnail_loc><video:title>${escapeVideoXml(video.name)}</video:title><video:description>${escapeVideoXml(video.description)}</video:description><video:content_loc>${escapeVideoXml(video.contentUrl)}</video:content_loc><video:duration>60</video:duration><video:publication_date>${escapeVideoXml(video.uploadDate)}</video:publication_date></video:video>`;
}
