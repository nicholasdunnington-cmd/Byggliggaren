import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

const SITE_URL = "https://byggliggaren.com";

function safeTarget(raw: string | null): string {
  if (!raw) return SITE_URL;
  try {
    const url = new URL(raw, SITE_URL);
    // Only allow redirects back to our own site.
    const host = url.hostname.toLowerCase();
    if (
      (url.protocol === "https:" || url.protocol === "http:") &&
      (host === "byggliggaren.com" || host.endsWith(".byggliggaren.com"))
    ) {
      return url.toString();
    }
  } catch {
    /* ignore */
  }
  return SITE_URL;
}

export const Route = createFileRoute("/api/public/email/click/$messageId")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const messageId = params.messageId;
        const target = safeTarget(new URL(request.url).searchParams.get("u"));

        try {
          const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
          const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
          if (messageId && supabaseUrl && serviceKey) {
            const supabase = createClient(supabaseUrl, serviceKey);
            const { data: existing } = await supabase
              .from("email_send_log")
              .select("recipient_email, template_name")
              .eq("message_id", messageId)
              .order("created_at", { ascending: false })
              .limit(1)
              .maybeSingle();
            const { data: alreadyClicked } = await supabase
              .from("email_send_log")
              .select("id")
              .eq("message_id", messageId)
              .eq("status", "clicked")
              .maybeSingle();
            if (existing && !alreadyClicked) {
              await supabase.from("email_send_log").insert({
                message_id: messageId,
                template_name: existing.template_name,
                recipient_email: existing.recipient_email,
                status: "clicked",
                metadata: { target },
              });
            }
          }
        } catch (err) {
          console.error("Email click tracking failed", err);
        }

        return new Response(null, {
          status: 302,
          headers: { Location: target, "Cache-Control": "no-store" },
        });
      },
    },
  },
});
