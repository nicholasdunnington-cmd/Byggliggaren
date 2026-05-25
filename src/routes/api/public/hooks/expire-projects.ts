import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { createStripeClient, type StripeEnv } from "@/lib/stripe.server";

let _sb: ReturnType<typeof createClient> | null = null;
function sb() {
  if (!_sb) {
    _sb = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );
  }
  return _sb;
}

async function scheduleCancel(subId: string): Promise<{ env: StripeEnv } | null> {
  const envs: StripeEnv[] = ["live", "sandbox"];
  for (const env of envs) {
    try {
      const stripe = createStripeClient(env);
      await stripe.subscriptions.update(subId, { cancel_at_period_end: true });
      return { env };
    } catch (e) {
      // Try next env
      continue;
    }
  }
  return null;
}

export const Route = createFileRoute("/api/public/hooks/expire-projects")({
  server: {
    handlers: {
      POST: async () => {
        const today = new Date().toISOString().slice(0, 10);

        // Find active projects whose end_date has passed and whose subscription
        // is not already set to cancel.
        const { data: rows, error } = await (sb().from("projects") as any)
          .select("id, name, end_date, stripe_subscription_id, cancel_at_period_end, active")
          .eq("active", true)
          .eq("cancel_at_period_end", false)
          .not("stripe_subscription_id", "is", null)
          .not("end_date", "is", null)
          .lt("end_date", today);

        if (error) {
          console.error("expire-projects query error", error);
          return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        const projects = (rows as Array<{
          id: string;
          name: string;
          end_date: string;
          stripe_subscription_id: string;
        }>) ?? [];

        const results: Array<{ id: string; ok: boolean; env?: string; error?: string }> = [];
        for (const p of projects) {
          const r = await scheduleCancel(p.stripe_subscription_id);
          if (r) {
            results.push({ id: p.id, ok: true, env: r.env });
            // Optimistically flag in DB; webhook will reconcile.
            await (sb().from("projects") as any)
              .update({ cancel_at_period_end: true })
              .eq("id", p.id);
          } else {
            results.push({ id: p.id, ok: false, error: "Stripe update failed in both envs" });
          }
        }

        return new Response(
          JSON.stringify({ checked: projects.length, results }),
          { headers: { "Content-Type": "application/json" } },
        );
      },
    },
  },
});
