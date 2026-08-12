import { createFileRoute } from "@tanstack/react-router";

function redirectTo(path: string) {
  return new Response(null, { status: 302, headers: { Location: path, "Cache-Control": "no-store" } });
}

export const Route = createFileRoute("/api/public/fortnox/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        const error = url.searchParams.get("error");

        if (error) return redirectTo(`/projekt?fortnox=denied`);
        if (!code || !state) return redirectTo(`/projekt?fortnox=error`);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: row } = await supabaseAdmin
          .from("fortnox_oauth_states")
          .select("state, user_id, project_id, created_at")
          .eq("state", state)
          .maybeSingle();

        if (!row) return redirectTo(`/projekt?fortnox=error`);
        await supabaseAdmin.from("fortnox_oauth_states").delete().eq("state", state);

        const age = Date.now() - new Date(row.created_at).getTime();
        if (age > 15 * 60 * 1000) return redirectTo(`/projekt?fortnox=expired`);

        const target = row.project_id ? `/projects/${row.project_id}/fortnox` : "/projekt";
        try {
          const { exchangeCode } = await import("@/lib/fortnox.server");
          await exchangeCode(row.user_id, code);
        } catch (err) {
          console.error("[Fortnox] callback failed", err);
          return redirectTo(`${target}?fortnox=error`);
        }
        return redirectTo(`${target}?fortnox=ok`);
      },
    },
  },
});
