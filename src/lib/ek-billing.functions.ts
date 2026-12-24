import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { EK_MONTHLY_GROSS_ORE, EK_PRICE_KEY, EK_PRODUCT_MARK, assertEkPrice, ekAccess, ekCheckoutTrialEnd, ekHasSubscription, ekReturnUrl, isEkSubscription } from "./ek-billing";

const input = z.object({ returnUrl: z.string().transform(ekReturnUrl), environment: z.enum(["sandbox", "live"]) });

/** Starts the personal subscription: 329 kr + moms per month, with whatever is left of the free month before the first charge. */
export const createEkCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }): Promise<{ clientSecret: string } | { error: string }> => {
    const { createStripeClient, getStripeErrorMessage } = await import("./stripe.server");
    const { logStripeProblem, resolveOrCreateCustomer } = await import("@/utils/payments.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    try {
      const { data: account, error } = await context.supabase.rpc("ek_ensure_account");
      if (error || !account) throw new Error("Kontot kunde inte läsas.");
      if (ekAccess(account, Date.now()).state === "demo") return { error: "Testkontot är permanent aktivt och behöver inget abonnemang." };
      if (ekHasSubscription(account.subscription_status)) return { error: "Du har redan ett abonnemang." };
      const stripe = createStripeClient(data.environment);
      const { data: profile } = await supabaseAdmin.from("profiles").select("email").eq("id", context.userId).maybeSingle();
      const email = (profile?.email as string | undefined) ?? undefined;
      const customer = await resolveOrCreateCustomer(stripe, { ...(email ? { email } : {}), userId: context.userId });
      // The receipt should carry the firm from the first payment; a failure here must never stop the checkout.
      try { const { applyEkFirmToCustomer } = await import("./ek-billing.server"); await applyEkFirmToCustomer(stripe, customer, account); } catch (failure) { console.error("Entreprenadkoll receipt details failed", failure); }
      const prices = await stripe.prices.list({ lookup_keys: [EK_PRICE_KEY] });
      const price = prices.data[0];
      if (!price) throw new Error("Priset hittades inte.");
      assertEkPrice(price);
      const trialEnd = ekCheckoutTrialEnd(Math.floor(Date.now() / 1000), account.trial_ends_at);
      const metadata = { product: EK_PRODUCT_MARK, userId: context.userId };
      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        ui_mode: "embedded_page",
        return_url: data.returnUrl,
        customer,
        locale: "sv",
        adaptive_pricing: { enabled: false },
        line_items: [{ quantity: 1, price_data: { currency: "sek", unit_amount: EK_MONTHLY_GROSS_ORE, tax_behavior: "inclusive", recurring: { interval: "month", interval_count: 1 }, product_data: { name: "Entreprenadkoll – personlig licens" } } }],
        metadata,
        subscription_data: { metadata, ...(trialEnd ? { trial_end: trialEnd } : {}) },
      });
      return { clientSecret: session.client_secret ?? "" };
    } catch (error) {
      const message = getStripeErrorMessage(error);
      await logStripeProblem({ userId: context.userId, environment: data.environment, source: "stripe.checkout", message: `Entreprenadkoll checkout failed: ${message}`, reason: `price:${EK_PRICE_KEY}`, stack: error instanceof Error ? error.stack ?? null : null });
      return { error: "Betalningen kunde inte startas. Försök igen om en stund." };
    }
  });

/** Stripe's own page for card, receipts and cancellation. */
export const createEkPortal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ data, context }): Promise<{ url: string } | { error: string }> => {
    const { createStripeClient } = await import("./stripe.server");
    const { data: account } = await context.supabase.from("ek_accounts").select("stripe_customer_id").eq("user_id", context.userId).maybeSingle();
    if (!account?.stripe_customer_id) return { error: "Det finns inget abonnemang att hantera ännu." };
    try {
      const portal = await createStripeClient(data.environment).billingPortal.sessions.create({ customer: account.stripe_customer_id, return_url: data.returnUrl });
      return { url: portal.url };
    } catch (error) {
      console.error("Entreprenadkoll portal failed", error);
      return { error: "Sidan för abonnemanget kunde inte öppnas. Försök igen om en stund." };
    }
  });

/** After checkout: read the subscription straight from Stripe so the page does not wait for the payment confirmation. */
export const syncEkSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ environment: z.enum(["sandbox", "live"]) }).parse(d))
  .handler(async ({ data, context }): Promise<{ synced: boolean }> => {
    const { createStripeClient } = await import("./stripe.server");
    const { applyEkSubscription } = await import("./ek-billing.server");
    try {
      const stripe = createStripeClient(data.environment);
      const found = await stripe.customers.search({ query: `metadata['userId']:'${context.userId}'`, limit: 1 });
      const customer = found.data[0];
      if (!customer) return { synced: false };
      const subscriptions = await stripe.subscriptions.list({ customer: customer.id, status: "all", limit: 20 });
      const own = subscriptions.data.filter((s) => isEkSubscription(s) && s.metadata["userId"] === context.userId);
      const subscription = own.find((s) => ekHasSubscription(s.status)) ?? own[0];
      if (!subscription) return { synced: false };
      await applyEkSubscription(subscription, data.environment);
      return { synced: true };
    } catch (error) {
      console.error("Entreprenadkoll subscription sync failed", error);
      return { synced: false };
    }
  });

/** After the firm's details change: the same name, address and company number on our receipts. */
export const syncEkReceiptDetails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ synced: boolean }> => {
    const { createStripeClient } = await import("./stripe.server");
    const { applyEkFirmToCustomer } = await import("./ek-billing.server");
    const { data: account } = await context.supabase.from("ek_accounts").select("stripe_customer_id, stripe_env, firm_name, firm_org_nr, firm_address").eq("user_id", context.userId).maybeSingle();
    if (!account?.stripe_customer_id || (account.stripe_env !== "live" && account.stripe_env !== "sandbox")) return { synced: false };
    try {
      return { synced: await applyEkFirmToCustomer(createStripeClient(account.stripe_env), account.stripe_customer_id, account) };
    } catch (error) {
      console.error("Entreprenadkoll receipt details failed", error);
      return { synced: false };
    }
  });
