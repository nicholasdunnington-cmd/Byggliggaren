import { notFound } from "@tanstack/react-router";
import { entreprenadkollPagesAllowed } from "./entreprenadkoll-host";

export const EK_CONTACT_EMAIL = "info@entreprenadkoll.se";

/** Entreprenadkoll's pages render in the browser only; other brands' domains answer "not found". */
export function requireEntreprenadkollPage() {
  if (!entreprenadkollPagesAllowed(window.location.hostname)) throw notFound();
}

export function ekHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} – Entreprenadkoll` },
      { name: "description", content: description },
      { name: "robots", content: "noindex, nofollow" },
      { name: "theme-color", content: "#17191c" },
      { property: "og:title", content: `${title} – Entreprenadkoll` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "icon", type: "image/svg+xml", href: "/entreprenadkoll-favicon.svg" }],
  };
}

export const ekDateTime = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("sv-SE", { timeZone: "Europe/Stockholm", dateStyle: "medium", timeStyle: "short" }) : "";
