import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { getSiteBrand } from "@/lib/site-brand";

export const Route = createFileRoute("/allmannyttan")({
  beforeLoad: ({ search }) => {
    if (getSiteBrand() !== "byggliggaren") throw notFound();
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(search)) {
      if (typeof value === "string") query.set(key, value);
    }
    const suffix = query.toString();
    throw redirect({ href: `/fastighetsbolag${suffix ? `?${suffix}` : ""}`, statusCode: 301 });
  },
  head: () => ({ meta: [
    { title: "Fastighetsbolag – ny adress | Byggliggaren" },
    { name: "description", content: "Information för allmännyttiga bostads- och fastighetsbolag finns nu på Byggliggarens sida Fastighetsbolag." },
    { property: "og:title", content: "Fastighetsbolag – ny adress | Byggliggaren" },
    { property: "og:description", content: "Personalliggare och närvarouppföljning för bostads- och fastighetsbolag." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
});
