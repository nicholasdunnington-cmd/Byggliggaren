import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { EkAccountsOverview } from "@/components/admin/EkAccountsOverview";
import { SiteFilter, useAdminSite } from "@/components/admin/SiteFilter";

export const Route = createFileRoute("/admin/entreprenadkoll")({
  head: () => ({ meta: [
    { title: "Entreprenadkoll | Superadmin" },
    { name: "description", content: "Konton, provperioder och abonnemang i Entreprenadkoll." },
    { property: "og:title", content: "Entreprenadkoll | Superadmin" },
    { property: "og:description", content: "Konton, provperioder och abonnemang i Entreprenadkoll." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AdminEntreprenadkoll,
});

function AdminEntreprenadkoll() {
  const [site, setSite] = useAdminSite();
  const navigate = useNavigate();
  useEffect(() => { setSite("entreprenadkoll"); }, []);
  return <div className="space-y-5">
    <SiteFilter value={site} onChange={(next) => {
      setSite(next);
      if (next !== "entreprenadkoll") void navigate({ to: "/admin/projekt" });
    }} />
    <EkAccountsOverview />
  </div>;
}
