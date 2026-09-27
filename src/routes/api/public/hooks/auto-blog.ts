import { createFileRoute } from "@tanstack/react-router";

// Anropas dagligen av schemaläggaren. Publicerar bara om inställt intervall
// (standard 2 dagar) passerat sedan senaste automatiska inlägget.
export const Route = createFileRoute("/api/public/hooks/auto-blog")({
  server: {
    handlers: {
      POST: async () => {
        try {
          const { generateAutoPost } = await import("@/lib/auto-blog.server");
          return Response.json(await generateAutoPost());
        } catch (e) {
          const message = e instanceof Error ? e.message : String(e);
          console.error("[auto-blog]", message);
          return Response.json({ ok: false, error: message }, { status: 500 });
        }
      },
    },
  },
});
