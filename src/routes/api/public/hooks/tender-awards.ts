import { createFileRoute } from "@tanstack/react-router";
import { authorizeScheduledHook } from "@/lib/scheduled-hook.server";

/** Daglig hämtning av tilldelade byggupphandlingar från TED; körs av pg_cron kl. 07. */
export const Route = createFileRoute("/api/public/hooks/tender-awards")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authorizeScheduledHook(request, "tender-awards");
        if (denied) return denied;
        const { syncTenderAwards } = await import("@/lib/tender-awards.server");
        try {
          return Response.json(await syncTenderAwards());
        } catch (e) {
          console.error("tender sync failed", e);
          return Response.json({ error: "sync failed" }, { status: 500 });
        }
      },
    },
  },
});
