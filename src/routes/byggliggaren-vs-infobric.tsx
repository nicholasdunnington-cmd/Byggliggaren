import { createFileRoute, redirect } from "@tanstack/react-router";

// Sidan är avpublicerad; gamla länkar skickas permanent till jämförelseguiden.
export const Route = createFileRoute("/byggliggaren-vs-infobric")({
  beforeLoad: () => {
    throw redirect({ href: "/jamfor", statusCode: 301 });
  },
  head: () => ({
    meta: [
      { title: "Jämför personalliggare | Byggliggaren" },
      { name: "description", content: "Sidan har flyttats till Byggliggarens guide för att välja personalliggare." },
      { property: "og:title", content: "Jämför personalliggare | Byggliggaren" },
      { property: "og:description", content: "Guide för att välja elektronisk personalliggare för bygg." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
});
