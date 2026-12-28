import { createFileRoute } from "@tanstack/react-router";
import { BookkeepingManager } from "@/components/admin/BookkeepingManager";
import { MonthlyFinance } from "@/components/admin/MonthlyFinance";

export const Route = createFileRoute("/admin/bokforing")({
  head: () => ({
    meta: [
      { title: "Bokföring – Admin | Byggliggaren" },
      { name: "description", content: "Byggliggarens interna bokföring med verifikat, återkommande kostnader och bokföringsrapporter." },
      { property: "og:title", content: "Bokföring – Admin | Byggliggaren" },
      { property: "og:description", content: "Hantera verifikat och återkommande kostnader i Byggliggarens administration." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminBookkeeping,
});

function AdminBookkeeping() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Bokföring</h1>
        <p className="text-sm text-muted-foreground">
          Verifikat, konteringsmallar, balanskontroll och huvudbok.
        </p>
      </div>
      <MonthlyFinance />
      <BookkeepingManager />
    </div>
  );
}
