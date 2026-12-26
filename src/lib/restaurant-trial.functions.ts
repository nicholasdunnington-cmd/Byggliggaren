import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canStartRestaurantTrial, RESTAURANT_TRIAL_DAYS } from "./restaurant-features";

/**
 * Startar gratis provmånad för en egen Restaurangboken-verksamhet som aldrig varit igång.
 * Ingen betalning, inget kort och ingen automatisk debitering; en gång per verksamhet.
 */
export const startRestaurantTrial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ projectId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    const { data: project } = await context.supabase
      .from("projects")
      .select("id, owner_id, site_brand, active, restaurant_trial_end, stripe_subscription_id, parent_project_id")
      .eq("id", data.projectId)
      .maybeSingle();
    if (!project || !canStartRestaurantTrial(project, context.userId)) throw new Error("Provmånaden kan inte startas för den här verksamheten");
    const trialEnd = new Date(Date.now() + RESTAURANT_TRIAL_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Villkoren upprepas i själva uppdateringen, så två samtidiga tryck aldrig ger två provmånader.
    const { data: rows, error } = await supabaseAdmin
      .from("projects")
      .update({ restaurant_trial_end: trialEnd, current_period_end: trialEnd, active: true, cancel_at_period_end: false })
      .eq("id", data.projectId)
      .eq("owner_id", context.userId)
      .eq("site_brand", "personalloggen")
      .eq("active", false)
      .is("restaurant_trial_end", null)
      .is("stripe_subscription_id", null)
      .is("parent_project_id", null)
      .select("id");
    if (error) throw new Error("Provmånaden kunde inte startas. Försök igen.");
    if (!rows?.length) throw new Error("Provmånaden kan inte startas för den här verksamheten");
    return { trialEnd };
  });
