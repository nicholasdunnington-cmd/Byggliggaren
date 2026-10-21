import { createFileRoute, notFound } from "@tanstack/react-router";
import { PizzaArticlePage, pizzaArticleHead } from "@/components/pizza/PizzaArticlePage";
import { requirePizzaPage } from "@/lib/pizza-page-access";
import { pizzaArticle } from "@/lib/pizza-articles";

export const Route = createFileRoute("/jamforelse/$slug")({
  beforeLoad: ({ params }) => {
    requirePizzaPage();
    if (!pizzaArticle(`/jamforelse/${params.slug}`)) throw notFound();
  },
  head: ({ params }) => pizzaArticleHead(`/jamforelse/${params.slug}`),
  component: ComparisonPage,
});

function ComparisonPage() {
  const { slug } = Route.useParams();
  return <PizzaArticlePage path={`/jamforelse/${slug}`} />;
}
