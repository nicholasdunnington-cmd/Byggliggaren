import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getEkReferral = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: token, error } = await context.supabase.rpc("ek_referral_code");
    if (error || !token) throw new Error("Din tipslänk kunde inte hämtas. Försök igen.");
    try {
      const { applyEkReferralRewards } = await import("./ek-referrals.server");
      await applyEkReferralRewards(context.userId);
    } catch (error) {
      console.error("Entreprenadkoll referral reward retry failed", error);
      // The earned month remains visible and saved for retry; sharing never disappears.
    }
    const [waiting, earned, applied] = await Promise.all([
      context.supabase.from("ek_referrals").select("id", { count: "exact", head: true }).is("paid_at", null),
      context.supabase.from("ek_referrals").select("id", { count: "exact", head: true }).not("paid_at", "is", null),
      context.supabase.from("ek_referrals").select("id", { count: "exact", head: true }).not("reward_applied_at", "is", null),
    ]);
    if (waiting.error || earned.error || applied.error) throw new Error("Dina tips kunde inte läsas. Försök igen.");
    return { token, waiting: waiting.count ?? 0, earned: earned.count ?? 0, applied: applied.count ?? 0 };
  });

export const claimEkReferral = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ token: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: claimed, error } = await context.supabase.rpc("ek_claim_referral", { code: data.token });
    if (error) throw new Error("Tipset kunde inte kopplas till kontot. Försök igen.");
    return { claimed: claimed === true };
  });