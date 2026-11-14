import { createFileRoute } from "@tanstack/react-router";
import { authorizeScheduledHook } from "@/lib/scheduled-hook.server";

/** Veckovis SCB-hämtning av restauranger/barer; körs av pg_cron måndag morgon. */
export const Route = createFileRoute("/api/public/hooks/scb-restaurants")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authorizeScheduledHook(request, "scb-restaurants");
        if (denied) return denied;
        const { runScbRestaurantSync } = await import("@/lib/scb.server");
        try {
          return Response.json(await runScbRestaurantSync("weekly"));
        } catch (e) {
          console.error("scb sync failed", e);
          return Response.json({ error: "sync failed" }, { status: 500 });
        }
      },
    },
  },
});
