import { createFileRoute } from "@tanstack/react-router";
import { authorizeScheduledHook } from "@/lib/scheduled-hook.server";

/** Hämtar kontaktuppgifter för nästa omgång befintliga restauranger; väcks av schemat medan hämtningen är påslagen och ställen återstår. */
export const Route = createFileRoute("/api/public/hooks/scb-restaurant-contacts")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authorizeScheduledHook(request, "scb-restaurant-contacts");
        if (denied) return denied;
        const { enrichBaselineBatch } = await import("@/lib/scb.server");
        try {
          return Response.json(await enrichBaselineBatch());
        } catch (e) {
          console.error("scb contacts failed", e);
          return Response.json({ error: "fetch failed" }, { status: 500 });
        }
      },
    },
  },
});
