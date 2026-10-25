import { createFileRoute } from "@tanstack/react-router";
import { PizzaArticlePage } from "@/components/pizza/PizzaArticlePage";
import { pizzaArticleHead } from "@/lib/pizza-article-head";
import { requirePizzaPage } from "@/lib/pizza-page-access";

export const Route = createFileRoute("/personalliggare-pizzeria")({
  beforeLoad: () => requirePizzaPage(),
  head: () => pizzaArticleHead("/personalliggare-pizzeria"),
  component: () => <PizzaArticlePage path="/personalliggare-pizzeria" />,
});
