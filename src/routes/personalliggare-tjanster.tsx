import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/personalliggare-tjanster")({
  beforeLoad: () => { throw redirect({ href: "/funktion", statusCode: 301 }); },
  head: () => ({ meta: [
    { title: "Byggliggarens tjänst för byggprojekt" },
    { name: "description", content: "Så fungerar Byggliggarens elektroniska personalliggare för byggprojekt." },
    { property: "og:title", content: "Byggliggarens tjänst för byggprojekt" },
    { property: "og:description", content: "Registrera närvaro och visa personalliggaren vid kontroll." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
});
