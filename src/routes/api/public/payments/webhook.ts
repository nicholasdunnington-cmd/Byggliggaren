import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { createStripeClient, type StripeEnv, verifyWebhook } from "@/lib/stripe.server";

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
  const item = subscription.items?.data?.[0];
  const periodEnd = item?.current_period_end ?? subscription.current_period_end;
  await (getSupabase().from("projects") as any)
    .update({
      active: isActive,
      stripe_subscription_id: subscription.id,
      stripe_customer_id: subscription.customer,
      cancel_at_period_end: subscription.cancel_at_period_end ?? false,
      current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    })
    .eq("id", projectId);
}

async function handleSubscriptionDeleted(subscription: any) {
  const projectId = subscription.metadata?.projectId;
  if (!projectId) return;
  await (getSupabase().from("projects") as any)
    .update({ active: false, cancel_at_period_end: false })
    .eq("id", projectId);
}

function resolveSubscriptionId(invoice: any): string | null {
  // Stripe Basil/Dahlia moved `subscription` to parent.subscription_details.
  const candidates = [
    invoice.parent?.subscription_details?.subscription,
    invoice.subscription,
    invoice.lines?.data?.[0]?.parent?.subscription_item_details?.subscription,
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.startsWith("sub_")) return c;
    if (c && typeof c === "object" && typeof c.id === "string") return c.id;
  }
  return null;
}

async function handleInvoicePaid(invoice: any, env: StripeEnv) {
  const sb = getSupabase();
  const stripe = createStripeClient(env);
  const hydratedInvoice = (!invoice.invoice_pdf || !invoice.hosted_invoice_url || !resolveSubscriptionId(invoice)) && invoice.id?.startsWith("in_")
    ? await stripe.invoices.retrieve(invoice.id)
    : invoice;
  const paidAmount = Number(hydratedInvoice.amount_paid ?? hydratedInvoice.total ?? 0);
  if (paidAmount <= 0) {
    console.log("invoice.paid ignored zero-amount invoice", hydratedInvoice.id);
    return;
  }
  // Resolve project via subscription id
  const subId = resolveSubscriptionId(hydratedInvoice);
  if (!subId) {
    console.log("invoice.paid without subscription", invoice.id);
    return;
  }
  const { data: project } = await (sb.from("projects") as any)
    .select("id, owner_id, name")
    .eq("stripe_subscription_id", subId)
    .maybeSingle();
  if (!project?.owner_id) {
    console.error("invoice.paid: no project for subscription", subId);
    return;
  }


  const line = hydratedInvoice.lines?.data?.[0];
  await (sb.from("receipts") as any).upsert(
    {
      user_id: project.owner_id,
      project_id: project.id,
      project_name: project.name ?? "",
      amount: paidAmount,
      currency: (hydratedInvoice.currency ?? "sek").toLowerCase(),
      stripe_invoice_id: hydratedInvoice.id,
      stripe_hosted_invoice_url: hydratedInvoice.hosted_invoice_url ?? null,
      stripe_pdf_url: hydratedInvoice.invoice_pdf ?? null,
      period_start: line?.period?.start ? new Date(line.period.start * 1000).toISOString() : null,
      period_end: line?.period?.end ? new Date(line.period.end * 1000).toISOString() : null,
    },
    { onConflict: "stripe_invoice_id" }
  );

  // Betalningen gick igenom – nollställ eventuell varning om nekat kort.
  await (sb.from("projects") as any)
    .update({ payment_failed_count: 0, payment_failed_at: null, payment_failed_invoice_url: null })
    .eq("id", project.id);
}

async function handleInvoicePaymentFailed(invoice: any, env: StripeEnv) {
  const sb = getSupabase();
  const stripe = createStripeClient(env);
  const hydrated = (!invoice.hosted_invoice_url || !resolveSubscriptionId(invoice)) && invoice.id?.startsWith("in_")
    ? await stripe.invoices.retrieve(invoice.id)
    : invoice;
  const subId = resolveSubscriptionId(hydrated);
  if (!subId) return;
  const attempts = Number(hydrated.attempt_count ?? 1) || 1;
  await (sb.from("projects") as any)
    .update({
      payment_failed_count: attempts,
      payment_failed_at: new Date().toISOString(),
      payment_failed_invoice_url: hydrated.hosted_invoice_url ?? null,
    })
    .eq("stripe_subscription_id", subId);
}

async function handleCheckoutCompleted(session: any, env: StripeEnv) {
  const sb = getSupabase();
  const projectId = session.metadata?.projectId;
  const userId = session.metadata?.userId;
  if (!projectId || !userId) {
    console.error("checkout.session.completed missing metadata", session.id);
    return;
  }
  const { data: project } = await (sb.from("projects") as any)
    .select("name, address, city, byggherre, huvudentreprenor, org_nr, start_date")
    .eq("id", projectId)
    .maybeSingle();

  const now = Math.floor(Date.now() / 1000);
  // The customer pays for a full month at activation. When the project starts
  // later, that paid period runs from the start date, so the next charge must
  // land 30 days after the start date instead of 30 days from today.
  const startTs = project?.start_date
    ? Math.floor(new Date(`${String(project.start_date).slice(0, 10)}T00:00:00Z`).getTime() / 1000)
    : null;
  const paidFrom = startTs && startTs > now ? startTs : now;
  const periodEnd = paidFrom + 30 * 24 * 60 * 60;
  const checkoutAmount = Number(session.amount_total ?? 0);

  // Push Stripe's next invoice to the end of the paid period (no extra charge).
  if (periodEnd > now + 30 * 24 * 60 * 60) {
    try {
      const subId = typeof session.subscription === "string"
        ? session.subscription
        : session.subscription?.id;
      if (subId) {
        const { createStripeClient } = await import("@/lib/stripe.server");
        const stripe = createStripeClient(env);
        await stripe.subscriptions.update(subId, {
          trial_end: periodEnd,
          proration_behavior: "none",
        });
      }
    } catch (e) {
      console.error("Could not defer next billing date", e);
    }
  }


  if (checkoutAmount <= 0) {
    console.log("checkout.session.completed ignored zero-amount session", session.id);
    return;
  }

  const { data: receiptRow } = await (sb.from("receipts") as any)
    .upsert(
      {
        user_id: userId,
        project_id: projectId,
        project_name: project?.name ?? "",
        amount: checkoutAmount,
        currency: (session.currency ?? "sek").toLowerCase(),
        stripe_invoice_id: session.invoice ?? session.id,
        period_start: new Date(paidFrom * 1000).toISOString(),
        period_end: new Date(periodEnd * 1000).toISOString(),
      },
      { onConflict: "stripe_invoice_id" }
    )
    .select("*")
    .maybeSingle();


  // Notify admin that a project was activated and paid, and send the
  // account holder a confirmation + receipt email.
  try {
    const { data: profile } = await (sb.from("profiles") as any)
      .select("email, full_name")
      .eq("id", userId)
      .maybeSingle();
    const gross = Number(session.amount_total ?? 0) / 100;
    const currency = String(session.currency ?? "sek").toUpperCase();
    const fmt = (v: number) =>
      `${v.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
    const net = gross / 1.25;
    const vat = gross - net;
    const customerEmail: string | null =
      profile?.email ?? session.customer_details?.email ?? null;

    const { sendAdminNotification } = await import("@/lib/admin-notify.server");
    await sendAdminNotification({
      event: "project_activated",
      userEmail: customerEmail,
      userName: profile?.full_name ?? null,
      projectName: project?.name ?? null,
      projectAddress: project?.address ?? null,
      projectCity: project?.city ?? null,
      amountLabel: `${fmt(gross)} inkl. moms`,
      idempotencyKey: `admin-activated-${session.id}`,
    });

    if (customerEmail) {
      // Generate the invoice PDF, store it and hand the email a direct
      // download link (outgoing mail cannot carry file attachments).
      let invoiceUrl = "https://byggliggaren.com/kvitton";
      try {
        if (receiptRow?.id) {
          const { buildReceiptPdf } = await import("@/lib/receipt-pdf.server");
          const { bytes, filename } = await buildReceiptPdf(
            receiptRow as any,
            project as any,
            "https://byggliggaren.com",
          );
          const path = `${userId}/${receiptRow.id}/${filename}`;
          await sb.storage.from("receipts").upload(path, bytes, {
            contentType: "application/pdf",
            upsert: true,
          });
          const { data: signed } = await sb.storage
            .from("receipts")
            .createSignedUrl(path, 60 * 60 * 24 * 365, { download: filename });
          if (signed?.signedUrl) invoiceUrl = signed.signedUrl;
        }
      } catch (e) {
        console.error("Receipt PDF generation failed", e);
      }

      const { queueTemplateEmail } = await import("@/lib/queue-email.server");
      await queueTemplateEmail({
        templateName: "project-receipt",
        to: customerEmail,
        idempotencyKey: `project-receipt-${session.id}`,
        templateData: {
          projectName: project?.name ?? null,
          projectAddress: project?.address ?? null,
          projectCity: project?.city ?? null,
          netLabel: fmt(net),
          vatLabel: fmt(vat),
          amountLabel: fmt(gross),
          periodLabel: `${new Date(paidFrom * 1000).toLocaleDateString("sv-SE")} – ${new Date(periodEnd * 1000).toLocaleDateString("sv-SE")}`,
          receiptUrl: invoiceUrl,
        },
      });
    }

  } catch (err) {
    console.error("Activation notifications failed", err);
  }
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
    case "checkout.session.completed":
      await handleCheckoutCompleted(event.data.object, env);
      break;
    case "invoice.paid":
    case "invoice.payment_succeeded":
      await handleInvoicePaid(event.data.object, env);
      break;
    case "invoice.payment_failed":
      await handleInvoicePaymentFailed(event.data.object, env);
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
