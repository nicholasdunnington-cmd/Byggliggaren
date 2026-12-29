import { createFileRoute, redirect } from "@tanstack/react-router";
import { saveAdminSite } from "@/components/admin/SiteFilter";

export const Route = createFileRoute("/admin/entreprenadkoll")({
  beforeLoad: () => {
    saveAdminSite("entreprenadkoll");
    throw redirect({ to: "/admin/projekt", replace: true });
  },
  head: () => ({ meta: [
    { title: "Entreprenadkoll | Superadmin" },
    { name: "description", content: "Konton, provperioder och abonnemang i Entreprenadkoll." },
    { property: "og:title", content: "Entreprenadkoll | Superadmin" },
    { property: "og:description", content: "Konton, provperioder och abonnemang i Entreprenadkoll." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => null,
});
