import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [
    { title: "Superadmin – Byggliggaren" },
    { name: "description", content: "Öppna besöksöversikten i Byggliggarens superadmin." },
    { property: "og:title", content: "Superadmin – Byggliggaren" },
    { property: "og:description", content: "Besöksöversikt och administration för Byggliggaren." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  beforeLoad: () => { throw redirect({ to: "/admin/analytics", replace: true }); },
});
