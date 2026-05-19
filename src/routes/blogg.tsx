import { createFileRoute } from "@tanstack/react-router";
import { MarketingHeader } from "@/components/MarketingHeader";

export const Route = createFileRoute("/blogg")({
  head: () => ({
    meta: [
      { title: "Blogg | Byggliggaren" },
      { name: "description", content: "Artiklar och nyheter om digital personalliggare, Skatteverkets krav och byggbranschen." },
      { property: "og:title", content: "Blogg | Byggliggaren" },
      { property: "og:description", content: "Artiklar om digital personalliggare och byggbranschen." },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.lovable.app/blogg" }],
  }),
  component: BloggPage,
});

function BloggPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 py-12">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Blogg</h1>
        <p className="mt-4 text-muted-foreground">
          Snart hittar du här artiklar om digital personalliggare, Skatteverkets krav och tips för byggbranschen.
        </p>
      </main>
    </div>
  );
}
