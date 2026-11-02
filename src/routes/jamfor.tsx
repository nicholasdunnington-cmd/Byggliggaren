import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/jamfor")({
  beforeLoad: () => { throw redirect({ href: "/funktion", statusCode: 301 }); },
  head: () => ({ meta: [
    { title: "Funktionerna i Byggliggaren" },
    { name: "description", content: "Läs om QR-incheckning, närvaro och rapporter i Byggliggaren." },
    { property: "og:title", content: "Funktionerna i Byggliggaren" },
    { property: "og:description", content: "QR-incheckning och rapporter för byggprojekt." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
});
