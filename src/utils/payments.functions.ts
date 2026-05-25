import { createServerFn } from "@tanstack/react-start";
import { type StripeEnv, createStripeClient } from "@/lib/stripe.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function resolveOrCreateCustomer(
  stripe: ReturnType<typeof createStripeClient>,
  options: { email?: string; userId?: string },
): Promise<string> {
  if (options.userId && !/^[a-zA-Z0-9_-]+$/.test(options.userId)) {
    throw new Error("Invalid userId");
  }
  if (options.userId) {
    const found = await stripe.customers.search({
      query: `metadata['userId']:'${options.userId}'`,
      limit: 1,
    });
    if (found.data.length) return found.data[0].id;
  }
  if (options.email) {
    const existing = await stripe.customers.list({ email: options.email, limit: 1 });
    if (existing.data.length) {
      const customer = existing.data[0];
      if (options.userId && customer.metadata?.userId !== options.userId) {
        await stripe.customers.update(customer.id, {
          metadata: { ...customer.metadata, userId: options.userId },
        });
      }
      return customer.id;
    }
  }
  const created = await stripe.customers.create({
    ...(options.email && { email: options.email }),
    ...(options.userId && { metadata: { userId: options.userId } }),
  });
  return created.id;
}

export const createProjectCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: {
    priceId: string;
    projectId: string;
    returnUrl: string;
    environment: StripeEnv;
  }) => {
    if (!/^[a-zA-Z0-9_-]+$/.test(data.priceId)) throw new Error("Invalid priceId");
    if (!/^[a-zA-Z0-9-]+$/.test(data.projectId)) throw new Error("Invalid projectId");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const stripe = createStripeClient(data.environment);

    // Verify ownership via RLS
    const { data: project, error: projErr } = await supabase
      .from("projects")
      .select("id, owner_id")
      .eq("id", data.projectId)
      .maybeSingle();
    if (projErr || !project) throw new Error("Project not found");

    // Fetch user email from profile
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("email")
      .eq("id", userId)
      .maybeSingle();
    const email = (profile?.email as string | undefined) ?? undefined;

    const customerId = await resolveOrCreateCustomer(stripe, { email, userId });

    // Resolve price: support direct Stripe price_xxx, product prod_xxx (uses first active recurring price), or lookup_key.
    let stripePrice;
    if (data.priceId.startsWith("price_")) {
      stripePrice = await stripe.prices.retrieve(data.priceId);
    } else if (data.priceId.startsWith("prod_")) {
      const prices = await stripe.prices.list({ product: data.priceId, active: true, limit: 100 });
      const recurring = prices.data.find((p) => p.type === "recurring") ?? prices.data[0];
      if (!recurring) throw new Error("No active price for product");
      stripePrice = recurring;
    } else {
      const prices = await stripe.prices.list({ lookup_keys: [data.priceId] });
      if (!prices.data.length) throw new Error("Price not found");
      stripePrice = prices.data[0];
    }


    const session = await stripe.checkout.sessions.create({
      line_items: [{ price: stripePrice.id, quantity: 1 }],
      mode: "subscription",
      ui_mode: "embedded_page",
      return_url: data.returnUrl,
      customer: customerId,
      customer_update: { address: "auto", name: "auto" },
      automatic_tax: { enabled: true },
      tax_id_collection: { enabled: true },
      metadata: { projectId: data.projectId, userId },
      subscription_data: { metadata: { projectId: data.projectId, userId } },
    });

    return session.client_secret;
  });

export const createBillingPortalSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; returnUrl: string; environment: StripeEnv }) => {
    if (!/^[a-zA-Z0-9-]+$/.test(data.projectId)) throw new Error("Invalid projectId");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: project, error } = await supabase
      .from("projects")
      .select("stripe_customer_id")
      .eq("id", data.projectId)
      .maybeSingle();
    if (error || !project?.stripe_customer_id) {
      throw new Error("No subscription found for this project");
    }

    const stripe = createStripeClient(data.environment);
    const portal = await stripe.billingPortal.sessions.create({
      customer: project.stripe_customer_id as string,
      return_url: data.returnUrl,
    });
    return portal.url;
  });

export const reactivateProjectSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; environment: StripeEnv }) => {
    if (!/^[a-zA-Z0-9-]+$/.test(data.projectId)) throw new Error("Invalid projectId");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: project, error } = await supabase
      .from("projects")
      .select("stripe_subscription_id")
      .eq("id", data.projectId)
      .maybeSingle();
    if (error || !project?.stripe_subscription_id) {
      throw new Error("No subscription found for this project");
    }

    const stripe = createStripeClient(data.environment);
    await stripe.subscriptions.update(project.stripe_subscription_id as string, {
      cancel_at_period_end: false,
    });
    return { success: true };
  });

export const cancelProjectSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; environment: StripeEnv }) => {
    if (!/^[a-zA-Z0-9-]+$/.test(data.projectId)) throw new Error("Invalid projectId");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: project, error } = await supabase
      .from("projects")
      .select("stripe_subscription_id")
      .eq("id", data.projectId)
      .maybeSingle();
    if (error || !project?.stripe_subscription_id) {
      throw new Error("No subscription found for this project");
    }

    const stripe = createStripeClient(data.environment);
    const sub = (await stripe.subscriptions.update(project.stripe_subscription_id as string, {
      cancel_at_period_end: true,
    })) as unknown as { current_period_end?: number };
    return {
      success: true,
      cancelAt: sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null,
    };
  });
