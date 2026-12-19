import { hasWorkshopFreeMonth } from "@/lib/workshop-free-month";
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { createStripeClient, type StripeEnv, verifyWebhook } from "@/lib/stripe.server";
import { restaurantReceiptState } from "@/lib/restaurant-payment-rules";
import { shouldNotifyFirstPayment, paidActivationKey } from "@/lib/admin-notification-rules";
import { scheduleDocumentsCancellation } from "@/lib/project-cancellation.server";
import type { Database } from "@/integrations/supabase/types";
import { documentRetentionUntil } from "@/lib/document-retention";
import { BUNDLE_ENDING_STATUS, addonShareOfInvoice, bundledAddonItem, isBundledSubscription } from "@/lib/addon-bundle";
import { CONSTRUCTION_ADDON_NAME } from "@/lib/construction-addon";
import { ekInvoiceSubscription, isEkSubscription } from "@/lib/ek-billing";
import { applyEkSubscription, notifyEkFirstPayment, notifyEkSubscriptionStarted } from "@/lib/ek-billing.server";

let _supabase: ReturnType<typeof createClient<Database>> | null = null;
function getSupabase() {
  if (!_supabase) {
    _supabase = createClient<Database>(
      process.env['SUPABASE_URL']!,
      process.env['SUPABASE_SERVICE_ROLE_KEY']!
    );
  }
  return _supabase;
}

const ACTIVE_STATUSES = new Set(["active", "trialing", "past_due"]);
const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;

function toUnixStartOfDay(value: unknown): number | null {
  if (!value) return null;
  const ts = Math.floor(new Date(`${String(value).slice(0, 10)}T00:00:00Z`).getTime() / 1000);
  return Number.isFinite(ts) ? ts : null;
}

function metadataUnix(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
}

function activationPeriod(input: {
  metadata?: Record<string, unknown> | null;
  projectStartDate?: unknown;
  referenceTs: number;
}) {
  const metadataStart = metadataUnix(input.metadata?.activationPaidFrom);
  const metadataEnd = metadataUnix(input.metadata?.activationPaidUntil);
  if (metadataStart && metadataEnd && metadataEnd > metadataStart) {
    return { start: metadataStart, end: metadataEnd };
  }

  const projectStart = toUnixStartOfDay(input.projectStartDate);
  const paidFrom = projectStart && projectStart > input.referenceTs ? projectStart : input.referenceTs;
  return { start: paidFrom, end: paidFrom + THIRTY_DAYS_SECONDS };
}

function isDocumentsAddon(metadata: any): boolean {
  return metadata?.addon === "documents";
}

async function applyDocumentsAddon(subscription: any) {
  const projectId = subscription.metadata?.projectId;
  if (!projectId) return;
  const isActive = ACTIVE_STATUSES.has(subscription.status);
  const item = subscription.items?.data?.[0];
  const periodEnd = item?.current_period_end ?? subscription.current_period_end;
  await (getSupabase().from("projects") as any)
    .update({
      documents_addon_active: isActive,
      documents_addon_status: subscription.status ?? null,
      documents_addon_gross_ore: item?.price?.unit_amount ?? null,
      documents_addon_subscription_id: subscription.id,
      documents_addon_customer_id: subscription.customer,
      documents_addon_cancel_at_period_end: subscription.cancel_at_period_end ?? false,
      documents_addon_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      ...(isActive ? { documents_retention_until: null } : {}),
    })
    .eq("id", projectId);
}

/** Tillägget som egen rad på projektets abonnemang (köpt i samma betalning). */
async function applyBundledAddon(subscription: any, projectId: string) {
  if (!isBundledSubscription(subscription)) return;
  const item = bundledAddonItem(subscription);
  // Raden borttagen = tillägget uppsagt separat; åtkomsten till periodslut sköts av expire-hooken.
  if (!item) return;
  const { data: project } = await getSupabase().from("projects")
    .select("documents_addon_status, documents_addon_subscription_id").eq("id", projectId).maybeSingle();
  // En sent levererad äldre händelse får inte väcka ett redan uppsagt tillägg,
  // och ett senare separat köpt tillägg får inte skrivas över.
  if (project?.documents_addon_status === BUNDLE_ENDING_STATUS) return;
  if (project?.documents_addon_subscription_id && project.documents_addon_subscription_id !== subscription.id) return;
  const isActive = ACTIVE_STATUSES.has(subscription.status);
  const periodEnd = item.current_period_end ?? subscription.current_period_end;
  await (getSupabase().from("projects") as any)
    .update({
      documents_addon_active: isActive,
      // Första månaden är betald direkt även när projektet startar senare.
      documents_addon_status: subscription.status === "trialing" ? "active" : subscription.status ?? null,
      documents_addon_gross_ore: item.price?.unit_amount ?? null,
      documents_addon_subscription_id: subscription.id,
      documents_addon_customer_id: subscription.customer,
      documents_addon_cancel_at_period_end: subscription.cancel_at_period_end ?? false,
      documents_addon_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
      ...(isActive ? { documents_retention_until: null } : {}),
    })
    .eq("id", projectId);
}

async function cancelProjectAddon(projectId: string, env: StripeEnv) {
  const { data: project, error } = await getSupabase().from("projects")
    .select("documents_addon_subscription_id").eq("id", projectId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!project?.documents_addon_subscription_id) return;
  const update = await scheduleDocumentsCancellation(createStripeClient(env), project?.documents_addon_subscription_id ?? null);
  if (update) {
    const { error: updateError } = await getSupabase().from("projects").update(update).eq("id", projectId);
    if (updateError) throw new Error(updateError.message);
  }
}

async function applySubscription(subscription: any, env: StripeEnv) {
  if (isDocumentsAddon(subscription.metadata)) {
    await applyDocumentsAddon(subscription);
    return;
  }
  const projectId = subscription.metadata?.projectId;
  if (!projectId) {
    console.error("No projectId in subscription metadata", subscription.id);
    return;
  }
  const isActive = ACTIVE_STATUSES.has(subscription.status);
  if (subscription.cancel_at_period_end || ["canceled", "unpaid", "incomplete_expired"].includes(subscription.status)) {
    await cancelProjectAddon(projectId, env);
  }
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
  await applyBundledAddon(subscription, projectId);
}

async function handleSubscriptionDeleted(subscription: any, env: StripeEnv) {
  const projectId = subscription.metadata?.projectId;
  if (!projectId) return;
  if (isDocumentsAddon(subscription.metadata)) {
    // Dokumenten raderas inte direkt – de behålls i 30 dagar och kan exporteras.
    const { data: project, error } = await getSupabase().from("projects")
      .select("documents_retention_until").eq("id", projectId).maybeSingle();
    if (error) throw new Error(error.message);
    await (getSupabase().from("projects") as any)
      .update({
        documents_addon_active: false,
        documents_addon_status: "canceled",
        documents_addon_subscription_id: null,
        documents_addon_cancel_at_period_end: false,
        documents_retention_until: documentRetentionUntil(Date.now(), project?.documents_retention_until ?? null),
      })
      .eq("id", projectId);
    return;
  }
  await cancelProjectAddon(projectId, env);
  const { data: ended } = await getSupabase().from("projects")
    .select("documents_addon_subscription_id, documents_retention_until").eq("id", projectId).maybeSingle();
  await (getSupabase().from("projects") as any)
    .update({
      active: false,
      cancel_at_period_end: false,
      // Gemensamt abonnemang: tillägget avslutas samtidigt, dokumenten sparas i 30 dagar.
      ...(ended?.documents_addon_subscription_id === subscription.id ? {
        documents_addon_active: false,
        documents_addon_status: "canceled",
        documents_addon_subscription_id: null,
        documents_addon_cancel_at_period_end: false,
        documents_retention_until: documentRetentionUntil(Date.now(), ended?.documents_retention_until ?? null),
      } : {}),
    })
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
  // Dokumenttillägget har egen prenumeration – betalstatus sätts där,
  // men kvitto/faktura hamnar på samma ställe som projektaktiveringen.
  const { data: addonProject } = await (sb.from("projects") as any)
    .select("id, owner_id, name, stripe_subscription_id")
    .eq("documents_addon_subscription_id", subId)
    .maybeSingle();
  // Gemensamt abonnemang: en faktura och ett kvitto, med tillägget som egen rad.
  const sharedInvoice = Boolean(addonProject?.id && addonProject.stripe_subscription_id === subId);
  let addonAmount: number | null = null;
  if (sharedInvoice) {
    await (sb.from("projects") as any)
      .update({ documents_addon_active: true, documents_addon_status: "active", documents_retention_until: null })
      .eq("id", addonProject.id);
    try {
      const shared: any = await stripe.subscriptions.retrieve(subId);
      addonAmount = addonShareOfInvoice(hydratedInvoice.lines?.data ?? [], paidAmount, shared.metadata?.bundledAddonPrice, CONSTRUCTION_ADDON_NAME) || null;
    } catch (e) {
      console.error("invoice.paid: could not split add-on row", e);
    }
  }
  if (addonProject?.id && !sharedInvoice) {
    await (sb.from("projects") as any)
      .update({ documents_addon_active: true, documents_addon_status: "active", documents_retention_until: null })
      .eq("id", addonProject.id);
    if (addonProject.owner_id) {
      const addonLine = hydratedInvoice.lines?.data?.[0];
      await (sb.from("receipts") as any).upsert(
        {
          user_id: addonProject.owner_id,
          project_id: addonProject.id,
          project_name: `${addonProject.name ?? ""} – ${CONSTRUCTION_ADDON_NAME}`.trim(),
          amount: paidAmount,
          currency: (hydratedInvoice.currency ?? "sek").toLowerCase(),
          stripe_invoice_id: hydratedInvoice.id,
          stripe_hosted_invoice_url: hydratedInvoice.hosted_invoice_url ?? null,
          stripe_pdf_url: hydratedInvoice.invoice_pdf ?? null,
          period_start: addonLine?.period?.start
            ? new Date(addonLine.period.start * 1000).toISOString()
            : null,
          period_end: addonLine?.period?.end ? new Date(addonLine.period.end * 1000).toISOString() : null,
        },
        { onConflict: "stripe_invoice_id" },
      );
    }
    return;
  }

  let { data: project } = await (sb.from("projects") as any)
    .select("id, owner_id, name, start_date, site_brand, address, city, byggherre, huvudentreprenor, org_nr, monthly_receipt_email, receipt_email")
    .eq("stripe_subscription_id", subId)
    .maybeSingle();


  let subscriptionMetadata: Record<string, unknown> | null = null;
  if (!project?.owner_id) {
    try {
      const subscription: any = await stripe.subscriptions.retrieve(subId);
      subscriptionMetadata = subscription.metadata ?? null;
      const projectId = subscription.metadata?.projectId;
      if (projectId) {
        const { data: projectByMetadata } = await (sb.from("projects") as any)
          .select("id, owner_id, name, start_date, site_brand, address, city, byggherre, huvudentreprenor, org_nr, monthly_receipt_email, receipt_email")
          .eq("id", projectId)
          .maybeSingle();
        project = projectByMetadata;
      }
    } catch (e) {
      console.error("invoice.paid: could not resolve subscription metadata", e);
    }
  }
  if (!project?.owner_id) {
    console.error("invoice.paid: no project for subscription", subId);
    return;
  }


  const line = hydratedInvoice.lines?.data?.[0];
  // Första fakturan kan komma före abonnemangshändelsen: läs då tilläggsraden ur fakturan.
  if (addonAmount == null && (hydratedInvoice.lines?.data?.length ?? 0) > 1) {
    addonAmount = addonShareOfInvoice(hydratedInvoice.lines.data, paidAmount, null, CONSTRUCTION_ADDON_NAME) || null;
  }
  const invoiceCreated = Number(hydratedInvoice.created ?? Math.floor(Date.now() / 1000));
  const initialActivationPeriod = activationPeriod({
    metadata: subscriptionMetadata,
    projectStartDate: project.start_date,
    referenceTs: invoiceCreated,
  });
  const isInitialSubscriptionInvoice = hydratedInvoice.billing_reason === "subscription_create";
  const { count: previousPaidCount, error: previousPaidError } = await sb.from("receipts")
    .select("id", { count: "exact", head: true })
    .eq("project_id", project.id)
    .gt("amount", 0)
    .neq("stripe_invoice_id", hydratedInvoice.id);
  if (previousPaidError) throw previousPaidError;
  const { data: receiptRow } = await (sb.from("receipts") as any).upsert(
    {
      user_id: project.owner_id,
      project_id: project.id,
      project_name: project.name ?? "",
      amount: paidAmount,
      ...(addonAmount ? { addon_amount: addonAmount } : {}),
      currency: (hydratedInvoice.currency ?? "sek").toLowerCase(),
      stripe_invoice_id: hydratedInvoice.id,
      stripe_hosted_invoice_url: hydratedInvoice.hosted_invoice_url ?? null,
      stripe_pdf_url: hydratedInvoice.invoice_pdf ?? null,
      period_start: isInitialSubscriptionInvoice
        ? new Date(initialActivationPeriod.start * 1000).toISOString()
        : line?.period?.start ? new Date(line.period.start * 1000).toISOString() : null,
      period_end: isInitialSubscriptionInvoice
        ? new Date(initialActivationPeriod.end * 1000).toISOString()
        : line?.period?.end ? new Date(line.period.end * 1000).toISOString() : null,
    },
    { onConflict: "stripe_invoice_id" }
  ).select("*").maybeSingle();

  if (shouldNotifyFirstPayment(paidAmount, previousPaidCount ?? 0)) {
    const { data: rawProfile } = await sb.from("profiles").select("email, full_name").eq("id", project.owner_id).maybeSingle();
    const profile = rawProfile as { email?: string | null; full_name?: string | null } | null;
    const { sendAdminNotification } = await import("@/lib/admin-notify.server");
    await sendAdminNotification({
      event: "project_activated",
      siteBrand: project.site_brand ?? "byggliggaren",
      projectName: project.name,
      projectAddress: project.address,
      projectCity: project.city,
      userEmail: profile?.email ?? hydratedInvoice.customer_email,
      userName: profile?.full_name,
      amountLabel: new Intl.NumberFormat("sv-SE", { style: "currency", currency: hydratedInvoice.currency ?? "sek" }).format(paidAmount / 100) + " inkl. moms",
      idempotencyKey: paidActivationKey(env, subId),
    });
  }

  // Betalningen gick igenom – nollställ eventuell varning om nekat kort.
  await (sb.from("projects") as any)
    .update({ payment_failed_count: 0, payment_failed_at: null, payment_failed_invoice_url: null, payment_grace_until: null })
    .eq("id", project.id);

  // Kunden väljer i Inställningar → Abonnemang om kvitton mejlas och till vilken adress.
  const receiptsOn = (project as any).monthly_receipt_email !== false;
  const receiptTo = ((project as any).receipt_email as string | null)?.trim() || null;
  // restaurangboken.se: kvittomejl med egen PDF vid varje betalning (även efter gratismånaden).
  if (project.site_brand === "personalloggen" && receiptRow?.id && receiptsOn) {
    try {
      const { data: profile } = await (sb.from("profiles") as any)
        .select("email")
        .eq("id", project.owner_id)
        .maybeSingle();
      const email: string | null = receiptTo ?? profile?.email ?? hydratedInvoice.customer_email ?? null;
      if (email) {
        let receiptUrl = "https://restaurangboken.se/kvitton";
        try {
          const { buildReceiptPdf } = await import("@/lib/receipt-pdf.server");
          const { bytes, filename } = await buildReceiptPdf(receiptRow as any, project as any, "https://restaurangboken.se", "personalloggen");
          const path = `${project.owner_id}/${receiptRow.id}/${filename}`;
          await sb.storage.from("receipts").upload(path, bytes, { contentType: "application/pdf", upsert: true });
          const { data: signed } = await sb.storage
            .from("receipts")
            .createSignedUrl(path, 60 * 60 * 24 * 365, { download: filename });
          if (signed?.signedUrl) receiptUrl = signed.signedUrl;
        } catch (e) {
          console.error("Loggen receipt PDF failed", e);
        }
        const currency = String(hydratedInvoice.currency ?? "sek").toUpperCase();
        const fmt = (v: number) => `${v.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
        const gross = paidAmount / 100;
        const net = gross / 1.25;
        const d = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" }) : "");
        const { queueTemplateEmail } = await import("@/lib/queue-email.server");
        await queueTemplateEmail({
          templateName: "loggen-payment-receipt",
          to: email,
          idempotencyKey: `loggen-receipt-${hydratedInvoice.id}`,
          templateData: {
            projectName: project.name ?? null,
            netLabel: fmt(net),
            vatLabel: fmt(gross - net),
            amountLabel: fmt(gross),
            periodLabel: receiptRow.period_start ? `${d(receiptRow.period_start)} – ${d(receiptRow.period_end)}` : null,
            receiptUrl,
          },
        });
      }
    } catch (e) {
      console.error("Loggen receipt email failed", e);
    }
  }

  // Byggliggaren: "Månadens kvitto" vid varje förnyelse (inte första betalningen,
  // som redan får aktiveringsmejlet). Kunden kan stänga av under Abonnemang.
  const isConstruction = !project.site_brand || project.site_brand === "byggliggaren";
  if (
    isConstruction &&
    receiptRow?.id &&
    hydratedInvoice.billing_reason === "subscription_cycle" &&
    project.monthly_receipt_email !== false
  ) {
    try {
      const { data: profile } = await (sb.from("profiles") as any)
        .select("email").eq("id", project.owner_id).maybeSingle();
      const email: string | null = receiptTo ?? profile?.email ?? hydratedInvoice.customer_email ?? null;
      if (email) {
        let receiptUrl = "https://byggliggaren.com/kvitton";
        let pdf: { bytes: Uint8Array; filename: string } | null = null;
        try {
          const { buildReceiptPdf } = await import("@/lib/receipt-pdf.server");
          const { bytes, filename } = await buildReceiptPdf(receiptRow as any, project as any, "https://byggliggaren.com", "byggliggaren");
          pdf = { bytes, filename };
          const path = `${project.owner_id}/${receiptRow.id}/${filename}`;
          await sb.storage.from("receipts").upload(path, bytes, { contentType: "application/pdf", upsert: true });
          const { data: signed } = await sb.storage.from("receipts")
            .createSignedUrl(path, 60 * 60 * 24 * 365, { download: filename });
          if (signed?.signedUrl) receiptUrl = signed.signedUrl;
        } catch (e) {
          console.error("Monthly receipt PDF failed", e);
        }
        const currency = String(hydratedInvoice.currency ?? "sek").toUpperCase();
        const gross = paidAmount / 100;
        const d = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" }) : "");
        const templateData = {
          projectName: project.name ?? null,
          receiptNumber: receiptRow.receipt_number ?? null,
          amountLabel: `${gross.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`,
          periodLabel: receiptRow.period_start ? `${d(receiptRow.period_start)} – ${d(receiptRow.period_end)}` : null,
          receiptUrl,
        };
        const idempotencyKey = `monthly-receipt-${hydratedInvoice.id}`;
        // PDF bifogas som fil via Resend; vid fel skickas länkversionen som förut.
        let sent = false;
        if (pdf) {
          const { sendReceiptWithAttachment } = await import("@/lib/resend-receipt.server");
          sent = await sendReceiptWithAttachment({ templateName: "monthly-receipt", to: email, idempotencyKey, templateData, pdf });
        }
        if (!sent) {
          const { queueTemplateEmail } = await import("@/lib/queue-email.server");
          await queueTemplateEmail({ templateName: "monthly-receipt", to: email, idempotencyKey, templateData });
        }
      }
    } catch (e) {
      console.error("Monthly receipt email failed", e);
    }
  }

  // Pizzaregistret: kvittomejl med egen PDF vid varje betalning (även efter gratismånaden).
  if (project.site_brand === "pizza" && receiptRow?.id && receiptsOn) {
    try {
      const { data: profile } = await (sb.from("profiles") as any)
        .select("email")
        .eq("id", project.owner_id)
        .maybeSingle();
      const email: string | null = receiptTo ?? profile?.email ?? hydratedInvoice.customer_email ?? null;
      if (email) {
        let receiptUrl = "https://pizzaregistret.se/kvitton";
        try {
          const { buildReceiptPdf } = await import("@/lib/receipt-pdf.server");
          const { bytes, filename } = await buildReceiptPdf(receiptRow as any, project as any, "https://pizzaregistret.se", "pizza");
          const path = `${project.owner_id}/${receiptRow.id}/${filename}`;
          await sb.storage.from("receipts").upload(path, bytes, { contentType: "application/pdf", upsert: true });
          const { data: signed } = await sb.storage
            .from("receipts")
            .createSignedUrl(path, 60 * 60 * 24 * 365, { download: filename });
          if (signed?.signedUrl) receiptUrl = signed.signedUrl;
        } catch (e) {
          console.error("Pizza receipt PDF failed", e);
        }
        const currency = String(hydratedInvoice.currency ?? "sek").toUpperCase();
        const fmt = (v: number) => `${v.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
        const gross = paidAmount / 100;
        const net = gross / 1.25;
        const d = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" }) : "");
        const { queueTemplateEmail } = await import("@/lib/queue-email.server");
        await queueTemplateEmail({
          templateName: "pizza-payment-receipt",
          to: email,
          idempotencyKey: `pizza-receipt-${hydratedInvoice.id}`,
          templateData: {
            projectName: project.name ?? null,
            netLabel: fmt(net),
            vatLabel: fmt(gross - net),
            amountLabel: fmt(gross),
            periodLabel: receiptRow.period_start ? `${d(receiptRow.period_start)} – ${d(receiptRow.period_end)}` : null,
            receiptUrl,
          },
        });
      }
    } catch (e) {
      console.error("Pizza receipt email failed", e);
    }
  }
}

async function handleInvoicePaymentFailed(invoice: any, env: StripeEnv) {
  const sb = getSupabase();
  const stripe = createStripeClient(env);
  const hydrated = (!invoice.hosted_invoice_url || !resolveSubscriptionId(invoice)) && invoice.id?.startsWith("in_")
    ? await stripe.invoices.retrieve(invoice.id)
    : invoice;
  const subId = resolveSubscriptionId(hydrated);
  if (!subId) return;

  // Nekad betalning på dokumenttillägget låser modulen men raderar inga dokument.
  const { data: addonFailed } = await (sb.from("projects") as any)
    .update({ documents_addon_status: "past_due" })
    .eq("documents_addon_subscription_id", subId)
    .select("id, stripe_subscription_id");
  // Gemensamt abonnemang: den nekade betalningen gäller även projektet, fortsätt nedan.
  if (((addonFailed as any[]) ?? []).some((p) => p.stripe_subscription_id !== subId)) return;

  const attempts = Number(hydrated.attempt_count ?? 1) || 1;
  // Projektet ska hållas aktivt i 5 dagar från första nekade betalningen.
  const graceUntil = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
  const { data: failedProjects } = await (sb.from("projects") as any)
    .update({
      payment_failed_count: attempts,
      payment_failed_at: new Date().toISOString(),
      payment_failed_invoice_url: hydrated.hosted_invoice_url ?? null,
      payment_grace_until: graceUntil,
      active: true,
    })
    .eq("stripe_subscription_id", subId)
    .select("id, name, owner_id");

  const amountDue = Number(hydrated.amount_due ?? 0);
  const amountLabel = amountDue
    ? `${(amountDue / 100).toLocaleString("sv-SE", { minimumFractionDigits: 2 })} kr`
    : null;
  const { sendPaymentFailedEmail } = await import("@/lib/payment-failed-email.server");
  for (const p of (failedProjects as Array<{ id: string; name: string | null; owner_id: string | null }>) ?? []) {
    if (!p.owner_id) continue;
    await sendPaymentFailedEmail({
      projectId: p.id,
      projectName: p.name,
      ownerId: p.owner_id,
      invoiceId: hydrated.id ?? null,
      attempt: attempts,
      amountLabel,
    });
  }
}

async function handleCheckoutCompleted(session: any, env: StripeEnv) {
  const sb = getSupabase();
  const projectId = session.metadata?.projectId;
  const userId = session.metadata?.userId;
  if (!projectId || !userId) {
    console.error("checkout.session.completed missing metadata", session.id);
    return;
  }
  // Dokumenttillägget kvitteras via invoice.paid – ingen aktiveringsmail/kvitto här.
  if (isDocumentsAddon(session.metadata)) return;
  const { data: project } = await (sb.from("projects") as any)
    .select("name, address, city, byggherre, huvudentreprenor, org_nr, start_date, site_brand, industry, monthly_receipt_email, receipt_email")
    .eq("id", projectId)
    .maybeSingle();

  const stripe = createStripeClient(env);
  const invoiceId = typeof session.invoice === "string" ? session.invoice : session.invoice?.id;
  const hydratedInvoice = invoiceId?.startsWith("in_")
    ? await stripe.invoices.retrieve(invoiceId)
    : null;
  const referenceTs = Number(session.created ?? hydratedInvoice?.created ?? Math.floor(Date.now() / 1000));
  const { start: paidFrom, end: periodEnd } = activationPeriod({
    metadata: session.metadata ?? null,
    projectStartDate: project?.start_date,
    referenceTs,
  });
  const checkoutAmount = Number(
    session.amount_total && session.amount_total > 0
      ? session.amount_total
      : hydratedInvoice?.amount_paid ?? hydratedInvoice?.total ?? 0,
  );


  if (checkoutAmount <= 0) {
    // restaurangboken.se: gratismånad – ingen faktura, men bekräftelse till kund och notis till admin.
    if ((project as any)?.site_brand === "personalloggen") {
      try {
        const { data: profile } = await (sb.from("profiles") as any)
          .select("email, full_name")
          .eq("id", userId)
          .maybeSingle();
        const email: string | null = profile?.email ?? session.customer_details?.email ?? null;
        const freeUntil = new Date(periodEnd * 1000).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
        const { sendAdminNotification } = await import("@/lib/admin-notify.server");
        await sendAdminNotification({
          event: "project_free_started",
          siteBrand: "personalloggen",
          userEmail: email,
          userName: profile?.full_name ?? null,
          projectName: project?.name ? `${project.name} (restaurangboken.se)` : "restaurangboken.se",
          projectAddress: project?.address ?? null,
          projectCity: project?.city ?? null,
          amountLabel: `0 kr – gratismånad till ${freeUntil}`,
          idempotencyKey: `admin-activated-${session.id}`,
        });
        if (email) {
          const { queueTemplateEmail } = await import("@/lib/queue-email.server");
          await queueTemplateEmail({
            templateName: "loggen-free-start",
            to: email,
            idempotencyKey: `loggen-free-start-${session.id}`,
            templateData: {
              projectName: project?.name ?? null,
              freeUntilLabel: freeUntil,
              priceLabel: "849 kr/mån exkl. moms (1 061,25 kr inkl. moms)",
            },
          });
        }
      } catch (e) {
        console.error("Loggen free-start notifications failed", e);
      }
      return;
    }
    // Pizzaregistret: gratismånad – ingen faktura, men bekräftelse till kund och notis till admin.
    if ((project as any)?.site_brand === "pizza") {
      try {
        const { data: profile } = await (sb.from("profiles") as any)
          .select("email, full_name")
          .eq("id", userId)
          .maybeSingle();
        const email: string | null = profile?.email ?? session.customer_details?.email ?? null;
        const freeUntil = new Date(periodEnd * 1000).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
        const { sendAdminNotification } = await import("@/lib/admin-notify.server");
        await sendAdminNotification({
          event: "project_free_started",
          siteBrand: "pizza",
          userEmail: email,
          userName: profile?.full_name ?? null,
          projectName: project?.name ? `${project.name} (Pizzaregistret)` : "Pizzaregistret",
          projectAddress: project?.address ?? null,
          projectCity: project?.city ?? null,
          amountLabel: `0 kr – gratismånad till ${freeUntil}`,
          idempotencyKey: `admin-activated-${session.id}`,
        });
        if (email) {
          const { queueTemplateEmail } = await import("@/lib/queue-email.server");
          await queueTemplateEmail({
            templateName: "pizza-free-start",
            to: email,
            idempotencyKey: `pizza-free-start-${session.id}`,
            templateData: {
              projectName: project?.name ?? null,
              freeUntilLabel: freeUntil,
              priceLabel: "299 kr/mån exkl. moms (373,75 kr inkl. moms)",
            },
          });
        }
      } catch (e) {
        console.error("Pizza free-start notifications failed", e);
      }
      return;
    }
    // Byggliggaren: verkstäder får gratismånad – ingen faktura nu, men notis till admin.
    if (hasWorkshopFreeMonth(project as any)) {
      try {
        const { data: profile } = await (sb.from("profiles") as any)
          .select("email, full_name")
          .eq("id", userId)
          .maybeSingle();
        const freeUntil = new Date(periodEnd * 1000).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
        const { sendAdminNotification } = await import("@/lib/admin-notify.server");
        await sendAdminNotification({
          event: "project_free_started",
          siteBrand: "byggliggaren",
          userEmail: profile?.email ?? session.customer_details?.email ?? null,
          userName: profile?.full_name ?? null,
          projectName: project?.name ? `${project.name} (verkstad)` : "Verkstad",
          projectAddress: project?.address ?? null,
          projectCity: project?.city ?? null,
          amountLabel: `0 kr – gratismånad till ${freeUntil}`,
          idempotencyKey: `admin-activated-${session.id}`,
        });
      } catch (e) {
        console.error("Workshop free-start notification failed", e);
      }
      return;
    }
    console.log("checkout.session.completed ignored zero-amount session", session.id);
    return;
  }

  // Samma fakturahantering oavsett vilken Stripe-händelse som kommer först.
  // Restaurangboken får aldrig Byggliggarens mall eller sessionsbaserade dubblett.
  if (project?.site_brand === "personalloggen") {
    if (restaurantReceiptState(hydratedInvoice) === "paid") {
      await handleInvoicePaid(hydratedInvoice, env);
    }
    return;
  }

  const checkoutAddonAmount = isBundledSubscription({ metadata: session.metadata })
    ? addonShareOfInvoice(hydratedInvoice?.lines?.data ?? [], checkoutAmount, session.metadata?.bundledAddonPrice, CONSTRUCTION_ADDON_NAME)
    : 0;
  const { data: receiptRow } = await (sb.from("receipts") as any)
    .upsert(
      {
        user_id: userId,
        project_id: projectId,
        project_name: project?.name ?? "",
        amount: checkoutAmount,
        ...(checkoutAddonAmount ? { addon_amount: checkoutAddonAmount } : {}),
        currency: (session.currency ?? hydratedInvoice?.currency ?? "sek").toLowerCase(),
        stripe_invoice_id: hydratedInvoice?.id ?? invoiceId ?? session.id,
        stripe_hosted_invoice_url: hydratedInvoice?.hosted_invoice_url ?? null,
        stripe_pdf_url: hydratedInvoice?.invoice_pdf ?? null,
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
    const gross = checkoutAmount / 100;
    const currency = String(session.currency ?? hydratedInvoice?.currency ?? "sek").toUpperCase();
    const fmt = (v: number) =>
      `${v.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
    const net = gross / 1.25;
    const vat = gross - net;
    const customerEmail: string | null =
      profile?.email ?? session.customer_details?.email ?? null;

    const { sendAdminNotification } = await import("@/lib/admin-notify.server");
    if (session.payment_status === "paid") await sendAdminNotification({
      event: "project_activated",
      siteBrand: project?.site_brand ?? "byggliggaren",
      userEmail: customerEmail,
      userName: profile?.full_name ?? null,
      projectName: project?.name ?? null,
      projectAddress: project?.address ?? null,
      projectCity: project?.city ?? null,
      amountLabel: `${fmt(gross)} inkl. moms`,
      idempotencyKey: paidActivationKey(env, typeof session.subscription === "string" ? session.subscription : session.subscription?.id ?? session.id),
    });

    const firstReceiptTo = (project as any)?.monthly_receipt_email === false
      ? null
      : ((project as any)?.receipt_email as string | null)?.trim() || customerEmail;
    if (firstReceiptTo) {
      // Generate the invoice PDF, store it and hand the email a direct
      // download link (outgoing mail cannot carry file attachments).
      let invoiceUrl = "https://byggliggaren.com/kvitton";
      let pdf: { bytes: Uint8Array; filename: string } | null = null;
      try {
        if (receiptRow?.id) {
          const { buildReceiptPdf } = await import("@/lib/receipt-pdf.server");
          const { bytes, filename } = await buildReceiptPdf(
            receiptRow as any,
            project as any,
            "https://byggliggaren.com",
            (project as any)?.site_brand === "pizza" ? "pizza" : "byggliggaren",
          );
          pdf = { bytes, filename };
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

      const templateData = {
        projectName: project?.name ?? null,
        projectAddress: project?.address ?? null,
        projectCity: project?.city ?? null,
        netLabel: fmt(net),
        vatLabel: fmt(vat),
        amountLabel: fmt(gross),
        periodLabel: `${new Date(paidFrom * 1000).toLocaleDateString("sv-SE")} – ${new Date(periodEnd * 1000).toLocaleDateString("sv-SE")}`,
        receiptUrl: invoiceUrl,
      };
      const idempotencyKey = `project-receipt-${session.id}`;
      // Endast Byggliggaren får PDF som bilaga via Resend (avsändardomänen är
      // Byggliggarens); övriga varumärken och fel faller tillbaka på länkmejlet.
      const isByggliggaren = !project?.site_brand || project.site_brand === "byggliggaren";
      let sent = false;
      if (isByggliggaren && pdf) {
        const { sendReceiptWithAttachment } = await import("@/lib/resend-receipt.server");
        sent = await sendReceiptWithAttachment({ templateName: "project-receipt", to: firstReceiptTo, idempotencyKey, templateData, pdf });
      }
      if (!sent) {
        const { queueTemplateEmail } = await import("@/lib/queue-email.server");
        await queueTemplateEmail({ templateName: "project-receipt", to: firstReceiptTo, idempotencyKey, templateData });
      }
    }

  } catch (err) {
    console.error("Activation notifications failed", err);
  }
}


// Påminnelse ca 3 dagar innan den gratis provperioden för Arbetsmiljö & Dokument
// övergår i betalning (Stripe skickar customer.subscription.trial_will_end).
async function handleTrialWillEnd(subscription: any) {
  if (!isDocumentsAddon(subscription.metadata)) return;
  if (subscription.status !== "trialing" || subscription.cancel_at_period_end) return;
  const projectId = subscription.metadata?.projectId;
  if (!projectId || !subscription.trial_end) return;
  const sb = getSupabase();
  const { data: project } = await (sb.from("projects") as any)
    .select("id, name, owner_id, site_brand")
    .eq("id", projectId)
    .maybeSingle();
  if (!project?.owner_id) return;
  if (project.site_brand && project.site_brand !== "byggliggaren") return;
  const { data: profile } = await (sb.from("profiles") as any)
    .select("email").eq("id", project.owner_id).maybeSingle();
  const email: string | null = profile?.email ?? null;
  if (!email) return;
  const chargeDate = new Date(subscription.trial_end * 1000).toLocaleDateString("sv-SE", {
    day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Stockholm",
  });
  const { queueTemplateEmail } = await import("@/lib/queue-email.server");
  await queueTemplateEmail({
    templateName: "addon-trial-ending",
    to: email,
    idempotencyKey: `addon-trial-ending-${subscription.id}-${subscription.trial_end}`,
    templateData: {
      projectName: project.name ?? null,
      chargeDate,
      grossOre: subscription.items?.data?.[0]?.price?.unit_amount ?? null,
      manageUrl: `https://byggliggaren.com/projects/${project.id}/dokument`,
    },
  });
}

async function handleWebhook(req: Request, env: StripeEnv) {
  const event = await verifyWebhook(req, env);
  // Entreprenadkolls personliga abonnemang hör till ett konto, inte ett projekt, och har sin egen hantering.
  if (isEkSubscription(event.data.object)) {
    if (event.type.startsWith("customer.subscription.") && event.type !== "customer.subscription.trial_will_end") {
      await applyEkSubscription(event.data.object, env);
      if (event.type === "customer.subscription.created") await notifyEkSubscriptionStarted(event.data.object, env);
    }
    return;
  }
  // Dess fakturor bär abonnemangets märke, inte ett eget, och hör aldrig till ett projekt.
  if (event.type.startsWith("invoice.") && ekInvoiceSubscription(event.data.object as any)) {
    if (event.type === "invoice.paid" || event.type === "invoice.payment_succeeded") await notifyEkFirstPayment(event.data.object, env);
    return;
  }
  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated":
      await applySubscription(event.data.object, env);
      break;
    case "customer.subscription.deleted":
      await handleSubscriptionDeleted(event.data.object, env);
      break;
    case "customer.subscription.trial_will_end":
      await handleTrialWillEnd(event.data.object);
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
