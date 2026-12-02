import { createFileRoute } from "@tanstack/react-router";
import { authorizeScheduledHook } from "@/lib/scheduled-hook.server";

/** Skickar planerade säljmejl vars tid har kommit; väcks av schemat var femte minut 07–16 när kön inte är tom. */
export const Route = createFileRoute("/api/public/hooks/outreach-send")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authorizeScheduledHook(request, "outreach-send");
        if (denied) return denied;
        const { processOutreachDue } = await import("@/lib/outreach.server");
        try {
          return Response.json(await processOutreachDue());
        } catch (e) {
          console.error("outreach send failed", e);
          return Response.json({ error: "send failed" }, { status: 500 });
        }
      },
    },
  },
});
