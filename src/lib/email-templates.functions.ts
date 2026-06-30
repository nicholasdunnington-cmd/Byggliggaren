import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { render } from "@react-email/components";
import * as React from "react";
import { TEMPLATES } from "@/lib/email-templates/registry";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error || !data) throw new Error("Forbidden");
}

export const adminListEmailTemplates = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const entries = Object.entries(TEMPLATES).map(([name, entry]) => {
      const subject =
        typeof entry.subject === "function"
          ? entry.subject(entry.previewData ?? {})
          : entry.subject;
      return {
        name,
        displayName: entry.displayName ?? name,
        subject,
        hasPreviewData: !!entry.previewData,
      };
    });

    return { templates: entries };
  });

export const adminRenderEmailTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { name: string }) => {
    if (!data.name || !TEMPLATES[data.name]) throw new Error("Unknown template");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const entry = TEMPLATES[data.name];
    if (!entry.previewData) {
      return { html: "<p>Mallen saknar exempeldata för förhandsgranskning.</p>" };
    }
    const html = await render(React.createElement(entry.component, entry.previewData));
    return { html };
  });
