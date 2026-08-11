import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const SITE_URL = "https://byggliggaren.com";

export const Route = createFileRoute("/api/public/r/$token")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const token = String(params.token ?? "").replace(/[^a-f0-9]/gi, "").slice(0, 64);
        const target = `${SITE_URL}/?utm_source=email&utm_medium=recommendation&utm_campaign=kundrekommendation`;

        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
        const serviceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];

        if (token && supabaseUrl && serviceKey) {
          try {
            const supabase = createClient(supabaseUrl, serviceKey);
            const { data: row } = await supabase
              .from("recommendations")
              .select("id, visit_count, first_visit_at")
              .eq("token", token)
              .maybeSingle();
            if (row) {
              const now = new Date().toISOString();
              await supabase
                .from("recommendations")
                .update({
                  visit_count: (row.visit_count ?? 0) + 1,
                  first_visit_at: row.first_visit_at ?? now,
                  last_visit_at: now,
                })
                .eq("id", row.id);
            }
          } catch (err) {
            console.error("recommendation visit tracking failed", err);
          }
        }

        return new Response(null, {
          status: 302,
          headers: { Location: target, "Cache-Control": "no-store" },
        });
      },
    },
  },
});
