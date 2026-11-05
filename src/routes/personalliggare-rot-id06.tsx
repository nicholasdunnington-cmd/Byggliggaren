import { createFileRoute, redirect } from "@tanstack/react-router";

// Gammal adress: skickas permanent till /personalliggare-rot.
export const Route = createFileRoute("/personalliggare-rot-id06")({
  beforeLoad: () => {
    throw redirect({ href: "/personalliggare-rot", statusCode: 301 });
  },
  head: () => ({
    meta: [
      { title: "Personalliggare för ROT | Byggliggaren" },
      { name: "description", content: "Sidan har flyttats till Byggliggarens sida om personalliggare för ROT och underentreprenörer." },
      { property: "og:title", content: "Personalliggare för ROT | Byggliggaren" },
      { property: "og:description", content: "Personalliggare för ROT och underentreprenörer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
});
