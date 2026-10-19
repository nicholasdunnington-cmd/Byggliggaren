import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

/** One publication event concerns one employee's shift, never a recipient list. */
export const publishRestaurantShift = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ shiftId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: shift, error } = await context.supabase.from("shifts").select("project_id").eq("id", data.shiftId).single();
    if (error || !shift) throw new Error("Passet kunde inte hittas");
    const { data: member } = await context.supabase.rpc("is_project_member", { _user: context.userId, _project: shift.project_id });
    if (!member) throw new Error("Du saknar behörighet att publicera schema");
    const { data: project } = await context.supabase.from("projects").select("site_brand, scheduling_enabled").eq("id", shift.project_id).single();
    if (project?.site_brand !== "personalloggen" || project.scheduling_enabled === false) throw new Error("Schemaläggning är inte aktiverad");
    const { data: published, error: publishError } = await context.supabase.from("shifts").update({ published: true }).eq("id", data.shiftId).eq("published", false).select("id").maybeSingle();
    if (publishError) throw publishError;
    return { published: Boolean(published) };
  });