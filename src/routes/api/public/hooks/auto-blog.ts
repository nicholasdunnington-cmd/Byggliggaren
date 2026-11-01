import { authorizeScheduledHook } from "@/lib/scheduled-hook.server";
import { createFileRoute } from "@tanstack/react-router";

// Anropas dagligen av schemaläggaren. Publicerar bara om inställt intervall
// (standard 2 dagar) passerat sedan senaste automatiska inlägget.
export const Route = createFileRoute("/api/public/hooks/auto-blog")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authorizeScheduledHook(request, "auto-blog");
        if (denied) return denied;
        try {
          const { generateAutoPost, BLOG_SITES } = await import("@/lib/auto-blog.server");
          // Varje sajt körs separat så ett fel på en sajt aldrig stoppar de andra.
          const results: Record<string, unknown> = {};
          for (const site of BLOG_SITES) {
            try {
              results[site] = await generateAutoPost({ site });
            } catch (e) {
              results[site] = { ok: false, error: e instanceof Error ? e.message : String(e) };
              console.error(`[auto-blog:${site}]`, results[site]);
            }
          }
          return Response.json(results);
        } catch (e) {
          const message = e instanceof Error ? e.message : String(e);
          console.error("[auto-blog]", message);
          return Response.json({ ok: false, error: message }, { status: 500 });
        }
      },
    },
  },
});
