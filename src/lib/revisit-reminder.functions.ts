import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Anropas vid sidvisning för inloggade personer. Om personen aldrig aktiverat
 * ett projekt skickas aktiveringspåminnelsen igen (max var 14:e dag, max 3 ggr).
 */
export const notifyRevisitWithoutProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { sendRevisitReminder } = await import("@/lib/revisit-reminder.server");
    return await sendRevisitReminder({ userId: context.userId });
  });
