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
        const nowIso = new Date().toISOString();
        const today = nowIso.slice(0, 10);

        // 1) Schedule Stripe cancellation for projects past end_date.
        const { data: toCancelRows, error: cancelErr } = await (sb().from("projects") as any)
          .select("id, name, end_date, stripe_subscription_id, cancel_at_period_end, active")
          .eq("active", true)
          .eq("cancel_at_period_end", false)
          .not("stripe_subscription_id", "is", null)
          .not("end_date", "is", null)
          .lt("end_date", today);

        if (cancelErr) {
          console.error("expire-projects cancel query error", cancelErr);
          return new Response(JSON.stringify({ error: cancelErr.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        const toCancel = (toCancelRows as Array<{
          id: string;
          stripe_subscription_id: string;
        }>) ?? [];

        const cancelResults: Array<{ id: string; ok: boolean; env?: string; error?: string }> = [];
        for (const p of toCancel) {
          const r = await scheduleCancel(p.stripe_subscription_id);
          if (r) {
            cancelResults.push({ id: p.id, ok: true, env: r.env });
            await (sb().from("projects") as any)
              .update({ cancel_at_period_end: true })
              .eq("id", p.id);
          } else {
            cancelResults.push({ id: p.id, ok: false, error: "Stripe update failed in both envs" });
          }
        }

        // 2) Deactivate projects where the paid period has expired.
        // Data (check_ins, employees, companies) is retained — Skatteverkets
        // arkiveringskrav (2 år) påverkas inte; bara active=false så QR/
        // incheckning stoppas.
        const { data: expiredRows, error: expErr } = await (sb().from("projects") as any)
          .select("id, name, current_period_end, end_date, payment_grace_until")
          .eq("active", true)
          .or(
            `current_period_end.lt.${nowIso},and(current_period_end.is.null,end_date.lt.${today})`,
          );

        if (expErr) {
          console.error("expire-projects expired query error", expErr);
          return new Response(JSON.stringify({ error: expErr.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        // Projekt med aktiv respitperiod (nekad betalning) hålls aktiva 5 dagar.
        const expired = ((expiredRows as Array<{ id: string; payment_grace_until: string | null }>) ?? [])
          .filter((p) => !(p.payment_grace_until && new Date(p.payment_grace_until) > new Date(nowIso)));
        const deactivated: string[] = [];
        for (const p of expired) {
          const { error: updErr } = await (sb().from("projects") as any)
            .update({ active: false })
            .eq("id", p.id);
          if (updErr) {
            console.error("expire-projects deactivate error", p.id, updErr);
          } else {
            deactivated.push(p.id);
          }
        }

        return new Response(
          JSON.stringify({
            scheduledCancel: toCancel.length,
            cancelResults,
            deactivated: deactivated.length,
            deactivatedIds: deactivated,
          }),
          { headers: { "Content-Type": "application/json" } },
        );
      },
    },
  },
});
