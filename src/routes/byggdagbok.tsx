import { createFileRoute, redirect } from "@tanstack/react-router";

// Tidigare adress – leder vidare så gamla länkar och bokmärken fungerar.
export const Route = createFileRoute("/byggdagbok")({
  beforeLoad: () => {
    throw redirect({ href: "/entreprenaddagbok", statusCode: 301 });
  },
});
