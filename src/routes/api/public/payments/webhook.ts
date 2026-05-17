import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { type StripeEnv, verifyWebhook } from "@/lib/stripe.server";

let _supabase: ReturnType<typeof createClient> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );
  }
  return _supabase;
}

const ACTIVE_STATUSES = new Set(["active", "trialing", "past_due"]);

async function applySubscription(subscription: any) {
  const projectId = subscription.metadata?.projectId;
  if (!projectId) {
    console.error("No projectId in subscription metadata", subscription.id);
    return;
  }
  const isActive = ACTIVE_STATUSES.has(subscription.status);
  await (getSupabase().from("projects") as any)
    .update({
      active: isActive,
      stripe_subscription_id: subscription.id,
      stripe_customer_id: subscription.customer,
    })
    .eq("id", projectId);
}

async function handleSubscriptionDeleted(subscription: any) {
  const projectId = subscription.metadata?.projectId;
  if (!projectId) return;
  await (getSupabase().from("projects") as any)
    .update({ active: false })
    .eq("id", projectId);
}

async function handleWebhook(req: Request, env: StripeEnv) {
  const event = await verifyWebhook(req, env);
  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
      await applySubscription(event.data.object);
      break;
    case "customer.subscription.deleted":
      await handleSubscriptionDeleted(event.data.object);
      break;
    default:
      console.log("Unhandled event:", event.type);
  }
}

export const Route = createFileRoute("/api/public/payments/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawEnv = new URL(request.url).searchParams.get("env");
        if (rawEnv !== "sandbox" && rawEnv !== "live") {
          console.error("Webhook invalid env:", rawEnv);
          return Response.json({ received: true, ignored: "invalid env" });
        }
        try {
          await handleWebhook(request, rawEnv);
          return Response.json({ received: true });
        } catch (e) {
          console.error("Webhook error:", e);
          return new Response("Webhook error", { status: 400 });
        }
      },
    },
  },
});
