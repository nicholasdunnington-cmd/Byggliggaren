import { createFileRoute, notFound } from "@tanstack/react-router";
import { PizzaArticlePage } from "@/components/pizza/PizzaArticlePage";
import { pizzaArticleHead } from "@/lib/pizza-article-head";
import { requirePizzaPage } from "@/lib/pizza-page-access";
import { pizzaArticle } from "@/lib/pizza-articles";

export const Route = createFileRoute("/guider/$slug")({
  beforeLoad: ({ params }) => {
    requirePizzaPage();
    if (!pizzaArticle(`/guider/${params.slug}`)) throw notFound();
  },
  head: ({ params }) => pizzaArticleHead(`/guider/${params.slug}`),
  component: GuidePage,
});

function GuidePage() {
  const { slug } = Route.useParams();
  return <PizzaArticlePage path={`/guider/${slug}`} />;
}
