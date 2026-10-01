import { createFileRoute } from "@tanstack/react-router";

function redirectTo(path: string) {
  return new Response(null, { status: 302, headers: { Location: path, "Cache-Control": "no-store" } });
}

export const Route = createFileRoute("/api/public/spiris/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");
        const error = url.searchParams.get("error");

        if (error) return redirectTo(`/projekt?spiris=denied`);
        if (!code || !state) return redirectTo(`/projekt?spiris=error`);

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: row } = await supabaseAdmin
          .from("spiris_oauth_states")
          .select("state, user_id, project_id, created_at")
          .eq("state", state)
          .maybeSingle();

        if (!row) return redirectTo(`/projekt?spiris=error`);
        await supabaseAdmin.from("spiris_oauth_states").delete().eq("state", state);

        const age = Date.now() - new Date(row.created_at).getTime();
        if (age > 15 * 60 * 1000) return redirectTo(`/projekt?spiris=expired`);

        const target = row.project_id ? `/projects/${row.project_id}/spiris` : "/projekt";
        try {
          const { exchangeCode } = await import("@/lib/spiris.server");
          await exchangeCode(row.user_id, code);
        } catch (err) {
          console.error("[Spiris] callback failed", err);
          return redirectTo(`${target}?spiris=error`);
        }
        return redirectTo(`${target}?spiris=ok`);
      },
    },
  },
});
