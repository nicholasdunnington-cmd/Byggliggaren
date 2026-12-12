import { createServerFn } from "@tanstack/react-start";
import { type StripeEnv, createStripeClient, getStripeErrorMessage } from "@/lib/stripe.server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertProjectOwner, isProjectOwner, logStripeProblem, resolveOrCreateCustomer } from "./payments.server";
import { stripeBillingEmail } from "@/lib/receipt-email";
import { hasWorkshopFreeMonth, workshopTrialEnd } from "@/lib/workshop-free-month";
import { BUNDLED_ADDON_MARK, canBundleAddon } from "@/lib/addon-bundle";
import { CONSTRUCTION_ADDON_NAME } from "@/lib/construction-addon";
import { assertRestaurantPrice, RESTAURANT_PRICE_KEY, RESTAURANT_MONTHLY_GROSS_ORE, restaurantCheckoutTrialEnd, restaurantTrialIsActive } from "@/lib/restaurant-payment-rules";

function assertSafeReturnUrl(raw: unknown): string {
  if (typeof raw !== "string" || raw.length > 2048) throw new Error("Invalid returnUrl");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Invalid returnUrl");
  }
  const host = url.hostname.toLowerCase();
  const ok =
    (url.protocol === "https:" &&
      (host === "byggliggaren.com" ||
        host.endsWith(".byggliggaren.com") ||
        /^(www\.)?pizz(a|eria)registret\.se$/.test(host) ||
        /^(www\.)?restaurangboken\.se$/.test(host) ||
        host.endsWith(".lovable.app") ||
        host.endsWith(".lovableproject.com"))) ||
    ((url.protocol === "http:" || url.protocol === "https:") && (host === "localhost" || host === "127.0.0.1"));
  if (!ok) throw new Error("Invalid returnUrl");
  return raw;
}

type CheckoutSessionResult =
  | { clientSecret: string }
  | { error: string };

export const createProjectCheckoutSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: {
    priceId: string;
    projectId: string;
    returnUrl: string;
    environment: StripeEnv;
    couponCode?: string;
    /** Byggliggaren: köp tillägget i samma betalning (egen rad, debiteras direkt). */
    withAddon?: boolean;
  }) => {
    if (!/^[a-zA-Z0-9_-]+$/.test(data.priceId)) throw new Error("Invalid priceId");
    if (!/^[a-zA-Z0-9-]+$/.test(data.projectId)) throw new Error("Invalid projectId");
    if (data.environment !== "sandbox" && data.environment !== "live") throw new Error("Invalid environment");
    data.returnUrl = assertSafeReturnUrl(data.returnUrl);
    return { ...data, withAddon: data.withAddon === true, couponCode: (data.couponCode ?? "").slice(0, 64) };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    let email: string | undefined;

    try {
      const stripe = createStripeClient(data.environment);

      await assertProjectOwner(supabase, userId, data.projectId);

      // Verify ownership via RLS
      const { data: project, error: projErr } = await supabase
        .from("projects")
        .select("id, name, start_date, site_brand, parent_project_id, industry, documents_addon_active, documents_addon_subscription_id, restaurant_trial_end")
        .eq("id", data.projectId)
        .maybeSingle();
      if (projErr || !project) throw new Error("Project not found");
      if (project.parent_project_id) {
        throw new Error("Verksamhetsstället ingår i huvudverksamhetens abonnemang. Aktivera huvudverksamheten i stället.");
      }
      if (project.site_brand === "personalloggen" && data.priceId !== RESTAURANT_PRICE_KEY) {
        throw new Error("Ogiltigt pris för Restaurangboken.");
      }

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

      if (!stripePrice.unit_amount || stripePrice.unit_amount <= 0) {
        throw new Error("Stripe-priset saknar belopp. Aktivering måste debitera fullt pris direkt.");
      }

      const now = Math.floor(Date.now() / 1000);
      const startTs = project.start_date
        ? Math.floor(new Date(`${String(project.start_date).slice(0, 10)}T00:00:00Z`).getTime() / 1000)
        : null;
      const hasFutureStart = Boolean(startTs && startTs > now);
      const activationPaidFrom = hasFutureStart && startTs ? startTs : now;
      const activationPaidUntil = activationPaidFrom + 30 * 24 * 60 * 60;

      const subscriptionData: {
        metadata: Record<string, string>;
        trial_end?: number;
      } = {
        metadata: {
          projectId: data.projectId,
          userId,
          activationPaidFrom: String(activationPaidFrom),
          activationPaidUntil: String(activationPaidUntil),
        },
      };

      const lineItems: Array<
        | { price: string; quantity: number }
        | {
            price_data: {
              currency: string;
              unit_amount: number;
              product_data: { name: string };
              recurring?: { interval: "day" | "week" | "month" | "year"; interval_count?: number };
              tax_behavior?: "inclusive" | "exclusive";
            };
            quantity: number;
          }
      > = [{ price: stripePrice.id, quantity: 1 }];

      // Pizzaregistret och restaurangboken.se: produktnamnet i kassan och på
      // Stripes kvitton nämner rätt varumärke i stället för Byggliggaren.
      const projectBrand = (project as { site_brand?: string }).site_brand;
      const isPizzaProject = projectBrand === "pizza";
      const isLoggenProject = projectBrand === "personalloggen";
      if (isLoggenProject) assertRestaurantPrice(stripePrice);
      if (isLoggenProject && stripePrice.recurring) {
        lineItems[0] = {
          price_data: {
            currency: stripePrice.currency,
            unit_amount: RESTAURANT_MONTHLY_GROSS_ORE,
            product_data: { name: "restaurangboken.se – Schema, tid och personalliggare" },
            recurring: { interval: stripePrice.recurring.interval, interval_count: stripePrice.recurring.interval_count },
            tax_behavior: "inclusive",
          },
          quantity: 1,
        } as (typeof lineItems)[number];
      }
      if (isPizzaProject && stripePrice.recurring) {
        lineItems[0] = {
          price_data: {
            currency: stripePrice.currency,
            unit_amount: stripePrice.unit_amount,
            product_data: { name: "Pizzaregistret – Personalliggaren för Pizzerior" },
            recurring: { interval: stripePrice.recurring.interval, interval_count: stripePrice.recurring.interval_count },
            ...(stripePrice.tax_behavior === "inclusive" || stripePrice.tax_behavior === "exclusive"
              ? { tax_behavior: stripePrice.tax_behavior }
              : {}),
          },
          quantity: 1,
        } as (typeof lineItems)[number];
      }

      const isWorkshopProject = hasWorkshopFreeMonth(project as { site_brand?: string | null; industry?: string | null });
      if (isWorkshopProject) {
        // Byggliggaren: endast verkstäder får första månaden gratis. Kortet sparas
        // nu och 299 kr/mån debiteras först när perioden tar slut.
        subscriptionData.trial_end = workshopTrialEnd(now, startTs);
        subscriptionData.metadata.workshopFreeMonth = "1";
      } else if (isPizzaProject || isLoggenProject) {
        // Pizzaregistret och restaurangboken.se: första månaden (30 dagar från start) är alltid gratis.
        // Kortet sparas nu och månadspriset debiteras först när perioden tar slut.
        const trialEnd = isLoggenProject ? restaurantCheckoutTrialEnd(now, project.restaurant_trial_end, startTs) : activationPaidUntil;
        if (trialEnd !== undefined) subscriptionData.trial_end = trialEnd;
        subscriptionData.metadata[isPizzaProject ? "pizzaFreeMonth" : "loggenFreeMonth"] = "1";
      } else if (hasFutureStart) {
        // Aktivering ska debiteras i dag. För projekt som startar senare tas
        // hela första månadsbetalningen som en engångsrad direkt, och den
        // löpande prenumerationen börjar debitera först när den betalda
        // 30-dagarsperioden tar slut. billing_cycle_anchor kan inte ligga
        // senare än nästa naturliga faktureringsdatum (Stripe avvisar det),
        // därför används trial_end – status blir "trialing" fram till dess,
        // vilket webhooken redan behandlar som aktivt.
        subscriptionData.trial_end = activationPaidUntil;
        lineItems.push({
          price_data: {
            currency: stripePrice.currency,
            unit_amount: stripePrice.unit_amount,
            product_data: { name: project.name ? `Aktivering – ${project.name}` : (isPizzaProject ? "Aktivering Pizzaregistret" : isLoggenProject ? "Aktivering restaurangboken.se" : "Aktivering Byggliggaren") },
            ...(stripePrice.tax_behavior === "inclusive" || stripePrice.tax_behavior === "exclusive"
              ? { tax_behavior: stripePrice.tax_behavior }
              : {}),
          },
          quantity: 1,
        });
      }

      // Kundkod som bara sänker tilläggets pris; projektpriset påverkas aldrig.
      const addonDeal = (await import("@/lib/construction-addon.server")).resolveAddonDeal(data.couponCode);
      // Tillägget i samma betalning: egen rad på samma abonnemang och faktura,
      // debiteras direkt utan provperiod. Gäller bara vanliga byggprojekt.
      if (data.withAddon && !isWorkshopProject && canBundleAddon(project)) {
        const { ensureConstructionAddonPrice } = await import("@/lib/construction-addon.server");
        const addonPrice = await ensureConstructionAddonPrice(stripe, addonDeal);
        if (addonDeal) subscriptionData.metadata["addonCode"] = addonDeal.code;
        lineItems.push({ price: addonPrice.id, quantity: 1 });
        subscriptionData.metadata["bundledAddon"] = BUNDLED_ADDON_MARK;
        subscriptionData.metadata["bundledAddonPrice"] = addonPrice.id;
        if (hasFutureStart && addonPrice.unit_amount) {
          lineItems.push({
            price_data: {
              currency: addonPrice.currency,
              unit_amount: addonPrice.unit_amount,
              product_data: { name: `${CONSTRUCTION_ADDON_NAME} – första månaden` },
              tax_behavior: "inclusive",
            },
            quantity: 1,
          });
        }
      }

      // Optional coupon: either a percentage off the first month only (duration: once),
      // or a free trial period (e.g. GRATIS14 – 14 dagar gratis, kort krävs men inget
      // dras förrän provperioden tar slut). VAT follows the discounted amount
      // automatically since the price is VAT-inclusive.
      let discounts: { coupon: string }[] | undefined;
      let appliedCoupon: { code: string; percent: number; trialDays: number } | null = null;
      if (data.couponCode && !addonDeal) {
        const { resolveCoupon, ensureStripeOnceCoupon, normalizeCode, incrementCouponRedemption } =
          await import("@/lib/coupons.server");
        const coupon = await resolveCoupon(data.couponCode);
        if (!coupon) throw new Error("Ogiltig kupongkod");
        if (coupon.trialDays) {
          // Gratis provperiod: prenumerationen startar som "trialing" och kortet
          // debiteras först när perioden tar slut. Kunden kan avbryta innan dess
          // utan att något dras. Gäller bara projekt utan framtida startdatum
          // (de har redan en trial_end för aktiveringsperioden).
          if (!hasFutureStart && !isPizzaProject && !isLoggenProject && !isWorkshopProject) {
            subscriptionData.trial_end = now + coupon.trialDays * 24 * 60 * 60;
          }
        } else if (coupon.percent > 0) {
          const couponId = await ensureStripeOnceCoupon(stripe, coupon.percent);
          discounts = [{ coupon: couponId }];
        }
        appliedCoupon = { code: normalizeCode(data.couponCode), percent: coupon.percent, trialDays: coupon.trialDays ?? 0 };
        await incrementCouponRedemption(data.couponCode);
      }
      if (appliedCoupon) {
        subscriptionData.metadata = {
          ...subscriptionData.metadata,
          couponCode: appliedCoupon.code,
          couponPercent: String(appliedCoupon.percent),
          ...(appliedCoupon.trialDays ? { couponTrialDays: String(appliedCoupon.trialDays) } : {}),
        };
      }

      const session = await stripe.checkout.sessions.create({
        line_items: lineItems,
        mode: "subscription",
        ui_mode: "embedded_page",
        return_url: data.returnUrl,
        customer: customerId,
        ...(isLoggenProject ? { locale: "sv" as const, adaptive_pricing: { enabled: false } } : {}),
        metadata: {
          projectId: data.projectId,
          userId,
          activationPaidFrom: String(activationPaidFrom),
          activationPaidUntil: String(activationPaidUntil),
          ...(subscriptionData.metadata["bundledAddon"] ? {
            bundledAddon: subscriptionData.metadata["bundledAddon"],
            bundledAddonPrice: subscriptionData.metadata["bundledAddonPrice"] ?? "",
          } : {}),
        },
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
    data.returnUrl = assertSafeReturnUrl(data.returnUrl);
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    await assertProjectOwner(supabase, context.userId, data.projectId);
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
    await assertProjectOwner(supabase, context.userId, data.projectId);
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

const CANCEL_REASONS = [
  "project_completed",
  "service_issues",
  "too_expensive",
  "missing_feature",
  "switched_provider",
  "not_needed",
  "other",
] as const;

export const cancelProjectSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; environment: StripeEnv; reason?: string; reasonNote?: string }) => {
    if (!/^[a-zA-Z0-9-]+$/.test(data.projectId)) throw new Error("Invalid projectId");
    if (data.environment !== "sandbox" && data.environment !== "live") throw new Error("Invalid environment");
    if (data.reason && !CANCEL_REASONS.includes(data.reason as (typeof CANCEL_REASONS)[number])) throw new Error("Invalid reason");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    try {
      await assertProjectOwner(supabase, context.userId, data.projectId);
      const { data: project, error } = await supabase.from("projects")
        .select("stripe_subscription_id,documents_addon_subscription_id")
        .eq("id", data.projectId).maybeSingle();
      if (error || !project?.stripe_subscription_id) throw new Error("No subscription found for this project");
      const { scheduleProjectCancellation } = await import("@/lib/project-cancellation.server");
      const update = await scheduleProjectCancellation(createStripeClient(data.environment), {
        stripe_subscription_id: project.stripe_subscription_id,
        documents_addon_subscription_id: project.documents_addon_subscription_id,
      });
      const { error: updateError } = await supabase.from("projects").update({
        ...update,
        ...(data.reason ? {
          cancel_reason: data.reason,
          cancel_reason_note: data.reasonNote?.slice(0, 1000) || null,
          cancel_reason_at: new Date().toISOString(),
        } : {}),
      }).eq("id", data.projectId);
      if (updateError) throw new Error(updateError.message);
      return { success: true, cancelAt: update.current_period_end };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

export const syncProjectReceiptAfterCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; environment: StripeEnv }) => {
    if (!/^[a-zA-Z0-9-]+$/.test(data.projectId)) throw new Error("Invalid projectId");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: project, error } = await supabase
      .from("projects")
      .select("id, name, start_date, stripe_subscription_id, site_brand, owner_id")
      .eq("id", data.projectId)
      .maybeSingle();

    if (error || !project) {
      throw new Error("Project not found");
    }

    if (!project.stripe_subscription_id) {
      return { synced: false, reason: "missing_subscription" as const };
    }
    // Kvittot tillhör alltid projektets ägare, även när en inbjuden medlem öppnar sidan.
    const receiptOwnerId = project.owner_id as string;

    const stripe = createStripeClient(data.environment);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (project.site_brand === "personalloggen") {
      const subscription = await stripe.subscriptions.retrieve(project.stripe_subscription_id);
      if (restaurantTrialIsActive(subscription, Math.floor(Date.now() / 1000))) {
        return { synced: true, source: "free_month" as const };
      }
    }
    const invoiceList = await stripe.invoices.list({
      subscription: project.stripe_subscription_id,
      limit: 10,
    });

    const latestInvoice = invoiceList.data.find((invoice) => {
      const amountPaid = Number(invoice.amount_paid ?? invoice.total ?? 0);
      return invoice.status === "paid" && amountPaid > 0;
    });

    if (latestInvoice?.id) {
      const invoice = (!latestInvoice.invoice_pdf || !latestInvoice.hosted_invoice_url)
        ? await stripe.invoices.retrieve(latestInvoice.id)
        : latestInvoice;
      const line = invoice.lines?.data?.[0];
      const isInitialSubscriptionInvoice = invoice.billing_reason === "subscription_create";
      let activationPaidFrom: number | null = null;
      let activationPaidUntil: number | null = null;
      if (isInitialSubscriptionInvoice) {
        try {
          const subscription: any = await stripe.subscriptions.retrieve(project.stripe_subscription_id);
          const fromMetadata = Number(subscription.metadata?.activationPaidFrom);
          const untilMetadata = Number(subscription.metadata?.activationPaidUntil);
          if (Number.isFinite(fromMetadata) && Number.isFinite(untilMetadata) && untilMetadata > fromMetadata) {
            activationPaidFrom = Math.floor(fromMetadata);
            activationPaidUntil = Math.floor(untilMetadata);
          }
        } catch {
          /* fallback below */
        }
        if (!activationPaidFrom || !activationPaidUntil) {
          const invoiceCreated = Number(invoice.created ?? Math.floor(Date.now() / 1000));
          const startTs = project.start_date
            ? Math.floor(new Date(`${String(project.start_date).slice(0, 10)}T00:00:00Z`).getTime() / 1000)
            : null;
          activationPaidFrom = startTs && startTs > invoiceCreated ? startTs : invoiceCreated;
          activationPaidUntil = activationPaidFrom + 30 * 24 * 60 * 60;
        }
      }
      await (supabaseAdmin.from("receipts") as any).upsert(
        {
          user_id: receiptOwnerId,
          project_id: project.id,
          project_name: project.name ?? "",
          amount: invoice.amount_paid ?? invoice.total ?? 0,
          currency: (invoice.currency ?? "sek").toLowerCase(),
          stripe_invoice_id: invoice.id,
          stripe_hosted_invoice_url: invoice.hosted_invoice_url ?? null,
          stripe_pdf_url: invoice.invoice_pdf ?? null,
          period_start: activationPaidFrom
            ? new Date(activationPaidFrom * 1000).toISOString()
            : line?.period?.start ? new Date(line.period.start * 1000).toISOString() : null,
          period_end: activationPaidUntil
            ? new Date(activationPaidUntil * 1000).toISOString()
            : line?.period?.end ? new Date(line.period.end * 1000).toISOString() : null,
        },
        { onConflict: "stripe_invoice_id" },
      );

      return {
        synced: true,
        source: "invoice" as const,
        invoiceId: String(invoice.id),
        amountMinor: Number(invoice.amount_paid ?? invoice.total ?? 0),
        currency: String(invoice.currency ?? "sek"),
      };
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

    // Restaurangboken: aldrig fabricera ett betalt kvitto från abonnemangspriset.
    if (project.site_brand === "personalloggen") {
      return { synced: false, reason: "awaiting_paid_invoice" as const };
    }

    const subscription = await stripe.subscriptions.retrieve(project.stripe_subscription_id);
    const item = subscription.items?.data?.[0];
    const periodStart = item?.current_period_start ?? (subscription as any).current_period_start;
    const periodEnd = item?.current_period_end ?? (subscription as any).current_period_end;

    await (supabaseAdmin.from("receipts") as any).upsert(
      {
        user_id: receiptOwnerId,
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

/* Gemensamt tillägg: nya köp 229 kr exkl. moms. Befintliga Stripe-priser ändras aldrig. */
const DOCUMENTS_ADDON_TRIAL_DAYS = 14;

export const createDocumentsAddonCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; returnUrl: string; environment: StripeEnv; addonCode?: string }) => {
    if (!/^[a-zA-Z0-9-]+$/.test(data.projectId)) throw new Error("Invalid projectId");
    if (data.environment !== "sandbox" && data.environment !== "live") throw new Error("Invalid environment");
    data.returnUrl = assertSafeReturnUrl(data.returnUrl);
    return { ...data, addonCode: String(data.addonCode ?? "").slice(0, 64) };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    try {
      const { data: project, error } = await supabase
        .from("projects")
        .select("id, name, stripe_customer_id, owner_id, site_brand, industry, active, documents_addon_active, documents_addon_subscription_id")
        .eq("id", data.projectId)
        .maybeSingle();
      if (error || !project) throw new Error("Project not found");
      if (project.owner_id !== userId || project.site_brand !== "byggliggaren" || (project.industry ?? "bygg") !== "bygg") throw new Error("Endast byggprojektets ägare kan köpa tillägget");
      if (!project.active) throw new Error("Aktivera personalliggaren först");
      if (project.documents_addon_active) throw new Error("Tillägget är redan aktivt och behåller sitt nuvarande pris");

      const stripe = createStripeClient(data.environment);
      if (project.documents_addon_subscription_id) {
        const current = await stripe.subscriptions.retrieve(project.documents_addon_subscription_id);
        if (["active", "trialing", "past_due", "incomplete", "unpaid", "paused"].includes(current.status)) throw new Error("Projektet har redan ett tilläggsabonnemang. Hantera det befintliga abonnemanget i stället.");
      }
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("email")
        .eq("id", userId)
        .maybeSingle();
      const email = (profile?.email as string | undefined) ?? undefined;
      const customerId =
        (project.stripe_customer_id as string | null) ||
        (await resolveOrCreateCustomer(stripe, { email, userId }));

      const { ensureConstructionAddonPrice, resolveAddonDeal } = await import("@/lib/construction-addon.server");
      const deal = resolveAddonDeal(data.addonCode);
      if (data.addonCode.trim() && !deal) throw new Error("Koden gäller inte för tillägget");
      const price = await ensureConstructionAddonPrice(stripe, deal);
      // 14 dagars gratis provperiod – bara första gången tillägget köps för projektet.
      const previous = await stripe.subscriptions.search({
        query: `metadata['projectId']:'${data.projectId}' AND metadata['addon']:'documents'`,
        limit: 1,
      });
      const previousBundle = await stripe.subscriptions.search({
        query: `metadata['projectId']:'${data.projectId}' AND metadata['bundledAddon']:'documents'`,
        limit: 1,
      });
      const trialEligible = previous.data.length === 0 && previousBundle.data.length === 0;
      const session = await stripe.checkout.sessions.create({
        line_items: [{ price: price.id, quantity: 1 }],
        locale: "sv",
        adaptive_pricing: { enabled: false },
        mode: "subscription",
        ui_mode: "embedded_page",
        return_url: data.returnUrl,
        customer: customerId,
        metadata: { projectId: data.projectId, userId, addon: "documents" },
        subscription_data: {
          metadata: { projectId: data.projectId, userId, addon: "documents", ...(deal ? { addonCode: deal.code } : {}) },
          ...(trialEligible && { trial_period_days: DOCUMENTS_ADDON_TRIAL_DAYS }),
        },
      });
      return { clientSecret: session.client_secret ?? "" };
    } catch (err) {
      const message = getStripeErrorMessage(err);
      await logStripeProblem({
        userId,
        projectId: data.projectId,
        environment: data.environment,
        source: "stripe.documents-addon",
        message: `Documents addon checkout failed: ${message}`,
        stack: err instanceof Error ? err.stack ?? null : null,
      });
      return { error: message };
    }
  });

export const cancelDocumentsAddon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; environment: StripeEnv }) => {
    if (!/^[a-zA-Z0-9-]+$/.test(data.projectId)) throw new Error("Invalid projectId");
    if (data.environment !== "sandbox" && data.environment !== "live") throw new Error("Invalid environment");
    return data;
  })
  .handler(async ({ data, context }) => {
    try {
      await assertProjectOwner(context.supabase, context.userId, data.projectId);
      const { data: project, error } = await context.supabase.from("projects")
        .select("documents_addon_subscription_id").eq("id", data.projectId).maybeSingle();
      if (error || !project?.documents_addon_subscription_id) throw new Error("Det finns ingen aktiv dokumentprenumeration för projektet");
      const { scheduleDocumentsCancellation } = await import("@/lib/project-cancellation.server");
      const update = await scheduleDocumentsCancellation(createStripeClient(data.environment), project.documents_addon_subscription_id);
      if (update) {
        const { error: updateError } = await context.supabase.from("projects").update(update).eq("id", data.projectId);
        if (updateError) throw new Error(updateError.message);
      }
      return { success: true, cancelAt: update?.documents_addon_period_end ?? null };
    } catch (error) {
      return { error: getStripeErrorMessage(error) };
    }
  });

/** För över projektets sparade kvittoadress till kundprofilen hos Stripe, så att även Stripes fakturor ställs dit. Adressen läses ur databasen, aldrig från anropet. */
export const syncReceiptEmailToStripe = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; environment: StripeEnv }) => {
    if (!/^[a-zA-Z0-9-]+$/.test(data.projectId)) throw new Error("Invalid projectId");
    if (data.environment !== "sandbox" && data.environment !== "live") throw new Error("Invalid environment");
    return data;
  })
  .handler(async ({ data, context }): Promise<{ synced: boolean }> => {
    const { supabase, userId } = context;
    const { data: project } = await supabase
      .from("projects")
      .select("owner_id, stripe_customer_id, receipt_email")
      .eq("id", data.projectId)
      .maybeSingle();
    const customerId = project?.stripe_customer_id;
    if (!project || !customerId || !isProjectOwner(project.owner_id, userId)) return { synced: false };
    const { data: profile } = await supabase.from("profiles").select("email").eq("id", userId).maybeSingle();
    const email = stripeBillingEmail(project.receipt_email, profile?.email);
    if (!email) return { synced: false };
    try {
      await createStripeClient(data.environment).customers.update(customerId, { email });
      return { synced: true };
    } catch (error) {
      await logStripeProblem({
        userId,
        projectId: data.projectId,
        environment: data.environment,
        source: "syncReceiptEmailToStripe",
        message: getStripeErrorMessage(error),
        stack: error instanceof Error ? error.stack ?? null : null,
      });
      return { synced: false };
    }
  });
