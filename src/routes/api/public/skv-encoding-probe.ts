import { createFileRoute } from "@tanstack/react-router";

// Tillfällig sondering: hur ser svenska tecken ut när de läses på servern?
export const Route = createFileRoute("/api/public/skv-encoding-probe")({
  server: {
    handlers: {
      GET: async () => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin
          .from("companies")
          .select("name")
          .limit(3)
          .order("created_at");
        const rows = (data ?? []) as { name: string }[];
        return Response.json({
          error: error?.message ?? null,
          rows: rows.map((r) => ({
            name: r.name,
            codepoints: [...r.name].map((c) => c.codePointAt(0)),
            utf8hex: Buffer.from(r.name, "utf8").toString("hex"),
          })),
        });
      },
    },
  },
});
