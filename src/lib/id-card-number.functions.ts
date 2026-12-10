import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { showsCardNumberField } from "./id-card-number";

/** Project owners and accepted admins switch the card-number requirement on or off for a construction project. */
export const updateCardNumberRequirement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ projectId: z.string().uuid(), required: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: allowed, error: permissionError } = await context.supabase.rpc("is_project_attendance_admin", { _user: context.userId, _project: data.projectId });
    if (permissionError || !allowed) throw new Error("Du har inte behörighet att ändra inställningen");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: project } = await supabaseAdmin.from("projects").select("site_brand,industry").eq("id", data.projectId).maybeSingle();
    if (!project || !showsCardNumberField(project.site_brand, project.industry)) throw new Error("Inställningen finns bara för byggprojekt");
    const { error } = await supabaseAdmin.from("projects").update({ card_number_required: data.required }).eq("id", data.projectId);
    if (error) throw new Error("Inställningen kunde inte sparas");
    return { ok: true };
  });
