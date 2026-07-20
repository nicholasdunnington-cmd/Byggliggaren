import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

// 1x1 transparent GIF
const PIXEL = new Uint8Array([
  0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x80, 0x00, 0x00,
  0xff, 0xff, 0xff, 0x00, 0x00, 0x00, 0x21, 0xf9, 0x04, 0x01, 0x00, 0x00, 0x00,
  0x00, 0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x02,
  0x44, 0x01, 0x00, 0x3b,
]);

function pixelResponse() {
  return new Response(PIXEL, {
    status: 200,
    headers: {
      "Content-Type": "image/gif",
      "Content-Length": String(PIXEL.byteLength),
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
      Pragma: "no-cache",
      Expires: "0",
    },
  });
}

export const Route = createFileRoute("/api/public/email/open/$messageId")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const messageId = params.messageId?.replace(/\.gif$/i, "");
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
        const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

        if (!messageId || !supabaseUrl || !supabaseServiceKey) {
          return pixelResponse();
        }

        try {
          const supabase = createClient(supabaseUrl, supabaseServiceKey);

          // Only log first open per message_id
          const { data: existing } = await supabase
            .from("email_send_log")
            .select("id, recipient_email, template_name")
            .eq("message_id", messageId)
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          const { data: alreadyOpened } = await supabase
            .from("email_send_log")
            .select("id")
            .eq("message_id", messageId)
            .eq("status", "opened")
            .maybeSingle();

          if (existing && !alreadyOpened) {
            await supabase.from("email_send_log").insert({
              message_id: messageId,
              template_name: existing.template_name,
              recipient_email: existing.recipient_email,
              status: "opened",
            });
          }
        } catch (err) {
          console.error("Email open tracking failed", err);
        }

        return pixelResponse();
      },
    },
  },
});
