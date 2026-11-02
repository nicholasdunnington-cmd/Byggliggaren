import { createFileRoute, redirect } from "@tanstack/react-router";

// Sidan är avpublicerad; gamla länkar skickas permanent till jämförelseguiden.
export const Route = createFileRoute("/byggliggaren-vs-eliggaren")({
  beforeLoad: () => {
    throw redirect({ href: "/jamfor", statusCode: 301 });
  },
  head: () => ({
    meta: [
      { title: "Välj personalliggare | Byggliggaren" },
      { name: "description", content: "Sidan har flyttats till Byggliggarens guide för att välja elektronisk personalliggare." },
      { property: "og:title", content: "Välj personalliggare | Byggliggaren" },
      { property: "og:description", content: "Guide för att välja elektronisk personalliggare för bygg." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
});
