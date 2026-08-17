import { createServerFn } from "@tanstack/react-start";
import { type StripeEnv, createStripeClient, getStripeErrorMessage } from "@/lib/stripe.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type CheckoutSessionResult =
  | { clientSecret: string }
  | { error: string };

async function logStripeProblem(input: {
  userId?: string | null;
  userEmail?: string | null;
  projectId?: string | null;
  environment: StripeEnv;
  source: string;
  message: string;
  reason?: string | null;
  stack?: string | null;
}) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("error_logs").insert({
      user_id: input.userId ?? null,
      user_email: input.userEmail ?? null,
      path: input.projectId ? `/projects/${input.projectId}` : null,
      source: input.source,
      message: input.message.slice(0, 4000),
      reason: [
        `Stripe ${input.environment}`,
        input.projectId ? `project:${input.projectId}` : null,
        input.reason,
      ].filter(Boolean).join(" · ").slice(0, 1000),
      stack: input.stack ? input.stack.slice(0, 8000) : null,
      user_agent: null,
    });
  } catch (logError) {
    console.error("Stripe problem could not be written to error log", logError);
  }
}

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
    couponCode?: string;
  }) => {
    if (!/^[a-zA-Z0-9_-]+$/.test(data.priceId)) throw new Error("Invalid priceId");
    if (!/^[a-zA-Z0-9-]+$/.test(data.projectId)) throw new Error("Invalid projectId");
    return { ...data, couponCode: (data.couponCode ?? "").slice(0, 64) };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    let email: string | undefined;

    try {
      const stripe = createStripeClient(data.environment);

      // Verify ownership via RLS
      const { data: project, error: projErr } = await supabase
        .from("projects")
        .select("id, owner_id, start_date")
        .eq("id", data.projectId)
        .maybeSingle();
      if (projErr || !project) throw new Error("Project not found");

      // Fetch user email from profile
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("email")
        .eq("id", userId)
        .maybeSingle();
      email = (profile?.email as string | undefined) ?? undefined;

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

      // Charge full 249 kr immediately, but anchor the 30-day period to start_date
      // so no days are "lost" between payment and project start.
      // proration_behavior: 'none' → no pro-rating for the gap; first cycle covers
      // through start_date, subsequent renewals are 30 days from the anchor.
      const subscriptionData: Record<string, unknown> = {
        metadata: { projectId: data.projectId, userId },
      };
      if (project.start_date) {
        const startMs = new Date(`${project.start_date}T00:00:00Z`).getTime();
        // Stripe requires billing_cycle_anchor to be in the future.
        if (Number.isFinite(startMs) && startMs > Date.now() + 60 * 1000) {
          subscriptionData.billing_cycle_anchor = Math.floor(startMs / 1000);
          // proration_behavior is only accepted together with an anchor.
          subscriptionData.proration_behavior = "none";
        }
      }

      // Optional coupon: gives a percentage off the first month only (duration: once),
      // so month 2 and onwards are charged at the ordinary price. VAT follows the
      // discounted amount automatically since the price is VAT-inclusive.
      let discounts: { coupon: string }[] | undefined;
      let appliedCoupon: { code: string; percent: number } | null = null;
      if (data.couponCode) {
        const { resolveCouponPercent, ensureStripeOnceCoupon, normalizeCode } = await import(
          "@/lib/coupons.server"
        );
        const percent = await resolveCouponPercent(data.couponCode);
        if (!percent) throw new Error("Ogiltig kupongkod");
        const couponId = await ensureStripeOnceCoupon(stripe, percent);
        discounts = [{ coupon: couponId }];
        appliedCoupon = { code: normalizeCode(data.couponCode), percent };
      }
      if (appliedCoupon) {
        (subscriptionData.metadata as Record<string, string>).couponCode = appliedCoupon.code;
        (subscriptionData.metadata as Record<string, string>).couponPercent = String(appliedCoupon.percent);
      }

      const session = await stripe.checkout.sessions.create({
        line_items: [{ price: stripePrice.id, quantity: 1 }],
        mode: "subscription",
        ui_mode: "embedded_page",
        return_url: data.returnUrl,
        customer: customerId,
        metadata: { projectId: data.projectId, userId },
        subscription_data: subscriptionData,
        ...(discounts ? { discounts } : {}),
      });

      return { clientSecret: session.client_secret ?? "" } satisfies CheckoutSessionResult;
    } catch (error) {
      const message = getStripeErrorMessage(error);
      await logStripeProblem({
        userId,
        userEmail: email ?? null,
        projectId: data.projectId,
        environment: data.environment,
        source: "stripe.checkout",
        message: `Stripe checkout failed: ${message}`,
        reason: `price:${data.priceId}`,
        stack: error instanceof Error ? error.stack ?? null : null,
      });
      return { error: message } satisfies CheckoutSessionResult;
    }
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
      throw new Error(
        "Det finns ingen löpande prenumeration kopplad till projektet. Aktivera projektet på nytt för att skapa en prenumeration.",
      );

    }

    const stripe = createStripeClient(data.environment);
    try {
      const portal = await stripe.billingPortal.sessions.create({
        customer: project.stripe_customer_id as string,
        return_url: data.returnUrl,
      });
      return portal.url;
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      // Stale customer (wrong Stripe env or deleted). Clear it so the user can re-checkout.
      if (/No such customer/i.test(message)) {
        await supabase
          .from("projects")
          .update({ stripe_customer_id: null, stripe_subscription_id: null })
          .eq("id", data.projectId);
        throw new Error(
          "Din betalningsprofil hittades inte längre hos Stripe. Aktivera projektet på nytt för att skapa en ny prenumeration.",
        );
      }
      throw err;
    }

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

export const syncProjectReceiptAfterCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; environment: StripeEnv }) => {
    if (!/^[a-zA-Z0-9-]+$/.test(data.projectId)) throw new Error("Invalid projectId");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: project, error } = await supabase
      .from("projects")
      .select("id, name, stripe_subscription_id")
      .eq("id", data.projectId)
      .maybeSingle();

    if (error || !project) {
      throw new Error("Project not found");
    }

    if (!project.stripe_subscription_id) {
      return { synced: false, reason: "missing_subscription" as const };
    }

    const stripe = createStripeClient(data.environment);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const invoiceList = await stripe.invoices.list({
      subscription: project.stripe_subscription_id,
      limit: 10,
    });

    const latestInvoice = invoiceList.data.find((invoice) => {
      const amountPaid = Number(invoice.amount_paid ?? invoice.total ?? 0);
      return invoice.status === "paid" || amountPaid > 0;
    });

    if (latestInvoice?.id) {
      const invoice = (!latestInvoice.invoice_pdf || !latestInvoice.hosted_invoice_url)
        ? await stripe.invoices.retrieve(latestInvoice.id)
        : latestInvoice;
      const line = invoice.lines?.data?.[0];
      await (supabaseAdmin.from("receipts") as any).upsert(
        {
          user_id: userId,
          project_id: project.id,
          project_name: project.name ?? "",
        amount: invoice.amount_paid ?? invoice.total ?? 0,
          currency: (invoice.currency ?? "sek").toLowerCase(),
          stripe_invoice_id: invoice.id,
          stripe_hosted_invoice_url: invoice.hosted_invoice_url ?? null,
          stripe_pdf_url: invoice.invoice_pdf ?? null,
          period_start: line?.period?.start ? new Date(line.period.start * 1000).toISOString() : null,
          period_end: line?.period?.end ? new Date(line.period.end * 1000).toISOString() : null,
        },
        { onConflict: "stripe_invoice_id" },
      );

      return { synced: true, source: "invoice" as const };
    }

    const { data: existingReceipt } = await supabase
      .from("receipts")
      .select("id")
      .eq("project_id", project.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingReceipt?.id) {
      return { synced: true, source: "existing" as const };
    }

    const subscription = await stripe.subscriptions.retrieve(project.stripe_subscription_id);
    const item = subscription.items?.data?.[0];
    const periodStart = item?.current_period_start ?? (subscription as any).current_period_start;
    const periodEnd = item?.current_period_end ?? (subscription as any).current_period_end;

    await (supabaseAdmin.from("receipts") as any).upsert(
      {
        user_id: userId,
        project_id: project.id,
        project_name: project.name ?? "",
        amount: item?.price?.unit_amount ?? 0,
        currency: (item?.price?.currency ?? "sek").toLowerCase(),
        stripe_invoice_id: subscription.id,
        period_start: periodStart ? new Date(periodStart * 1000).toISOString() : null,
        period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      },
      { onConflict: "stripe_invoice_id" },
    );

    return { synced: true, source: "subscription" as const };
  });
