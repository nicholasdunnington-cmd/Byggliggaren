import { createFileRoute, redirect } from "@tanstack/react-router";

// Den separata kontrollvyn är borttagen: dokumenten visas och delas direkt
// från Arbetsmiljö & Dokument. Adressen finns kvar för gamla bokmärken.
export const Route = createFileRoute("/projects/$id/kontroll")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/projects/$id/dokument", params: { id: params.id }, replace: true });
  },
});
