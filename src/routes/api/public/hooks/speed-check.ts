import { authorizeScheduledHook } from "@/lib/scheduled-hook.server";
import { createFileRoute } from "@tanstack/react-router";

// Daglig automatisk mätning (anropas av schemaläggare). Mäter bara våra egna
// publika sidor och spärras till en körning per 30 minuter.
export const Route = createFileRoute("/api/public/hooks/speed-check")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authorizeScheduledHook(request, "speed-check");
        if (denied) return denied;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const since = new Date(Date.now() - 30 * 60 * 1000).toISOString();
        const { count } = await supabaseAdmin
          .from("page_speed_checks" as any)
          .select("id", { count: "exact", head: true })
          .gte("created_at", since);
        if ((count ?? 0) > 0) return Response.json({ skipped: true });
        const { runSpeedChecks } = await import("@/lib/page-speed.server");
        const rows = await runSpeedChecks("auto");
        return Response.json({ ok: true, rows });
      },
    },
  },
});
