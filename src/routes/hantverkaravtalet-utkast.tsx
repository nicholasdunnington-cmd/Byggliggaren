import { createFileRoute } from "@tanstack/react-router";
import { HantverkaravtaletLanding } from "@/components/hantverkaravtalet/HantverkaravtaletLanding";

export const Route = createFileRoute("/hantverkaravtalet-utkast")({
  head: () => ({
    meta: [
      { title: "Entreprenadkoll – avtal och tillägg direkt i mobilen | Utkast" },
      { name: "description", content: "Ett utkast för små hantverksföretag: grundavtal, ÄTA och SMS-klartecken och fakturaunderlag till bokföringen. 329 kr/mån exkl. moms per person." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Entreprenadkoll – gör jobbet. Få betalt. Utan tjafs." },
      { property: "og:description", content: "Avtal, tillägg och ROT-underlag för den lilla hantverksfirman. Förhandsvisning." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "icon", type: "image/svg+xml", href: "/entreprenadkoll-favicon.svg" }],
  }),
  component: HantverkaravtaletLanding,
});