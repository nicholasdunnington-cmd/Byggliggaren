import { createFileRoute } from "@tanstack/react-router";
import { BookkeepingManager } from "@/components/admin/BookkeepingManager";

export const Route = createFileRoute("/admin/bokforing")({
  head: () => ({
    meta: [
      { title: "Bokföring – Admin | Byggliggaren" },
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
      <BookkeepingManager />
    </div>
  );
}
