import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createStripeClient, type StripeEnv } from "@/lib/stripe.server";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error || !data) throw new Error("Forbidden");
}

export const adminListProjects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const { data: projects, error } = await supabaseAdmin
      .from("projects")
      .select("id,name,address,owner_id,active,start_date,end_date,created_at,stripe_subscription_id")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const ownerIds = [...new Set((projects ?? []).map((p) => p.owner_id).filter(Boolean))] as string[];
    let ownersMap: Record<string, { email: string | null; full_name: string | null }> = {};
    if (ownerIds.length) {
      const { data: owners } = await supabaseAdmin
        .from("profiles")
        .select("id,email,full_name")
        .in("id", ownerIds);
      ownersMap = Object.fromEntries((owners ?? []).map((o) => [o.id, { email: o.email, full_name: o.full_name }]));
    }

    return (projects ?? []).map((p) => ({
      ...p,
      owner: p.owner_id ? ownersMap[p.owner_id] ?? null : null,
    }));
  });

export const adminSetProjectActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; active: boolean; freeMonth?: boolean }) => {
    if (!data.projectId) throw new Error("Missing projectId");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const update: { active: boolean; current_period_end?: string; cancel_at_period_end?: boolean } = { active: data.active };
    if (data.active && data.freeMonth) {
      const end = new Date();
      end.setMonth(end.getMonth() + 1);
      update.current_period_end = end.toISOString();
      update.cancel_at_period_end = true;
    }

    const { error } = await supabaseAdmin
      .from("projects")
      .update(update)
      .eq("id", data.projectId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminListSubscriptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { environment: StripeEnv }) => {
    if (data.environment !== "sandbox" && data.environment !== "live") throw new Error("Bad env");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const { data: projects, error } = await supabaseAdmin
      .from("projects")
      .select("id,name,owner_id,stripe_subscription_id,stripe_customer_id,active")
      .not("stripe_subscription_id", "is", null);
    if (error) throw new Error(error.message);

    const ownerIds = [...new Set((projects ?? []).map((p) => p.owner_id).filter(Boolean))] as string[];
    let ownersMap: Record<string, { email: string | null }> = {};
    if (ownerIds.length) {
      const { data: owners } = await supabaseAdmin
        .from("profiles")
        .select("id,email")
        .in("id", ownerIds);
      ownersMap = Object.fromEntries((owners ?? []).map((o) => [o.id, { email: o.email }]));
    }

    const stripe = createStripeClient(data.environment);
    const results = await Promise.all(
      (projects ?? []).map(async (p) => {
        let sub: {
          status: string | null;
          current_period_end: number | null;
          amount: number | null;
          currency: string | null;
          interval: string | null;
          cancel_at_period_end: boolean | null;
        } = {
          status: null,
          current_period_end: null,
          amount: null,
          currency: null,
          interval: null,
          cancel_at_period_end: null,
        };
        try {
          const s: any = await stripe.subscriptions.retrieve(p.stripe_subscription_id!);
          const item = s.items?.data?.[0];
          sub = {
            status: s.status,
            current_period_end: item?.current_period_end ?? s.current_period_end ?? null,
            amount: item?.price?.unit_amount ?? null,
            currency: item?.price?.currency ?? null,
            interval: item?.price?.recurring?.interval ?? null,
            cancel_at_period_end: s.cancel_at_period_end ?? false,
          };
        } catch {
          /* unreachable subscription — skip */
        }
        return {
          project_id: p.id,
          project_name: p.name,
          active: p.active,
          owner_email: p.owner_id ? ownersMap[p.owner_id]?.email ?? null : null,
          ...sub,
        };
      })
    );
    return results;
  });

export const adminListReceipts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { environment: StripeEnv }) => {
    if (data.environment !== "sandbox" && data.environment !== "live") throw new Error("Bad env");
    return data;
  })
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const { data: receipts, error } = await supabaseAdmin
      .from("receipts")
      .select("id,project_id,project_name,user_id,amount,currency,stripe_invoice_id,stripe_pdf_url,stripe_hosted_invoice_url,period_start,period_end,created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);

    const projectIds = [...new Set((receipts ?? []).map((r) => r.project_id).filter(Boolean))] as string[];
    const ownerIds = [...new Set((receipts ?? []).map((r) => r.user_id).filter(Boolean))] as string[];

    let projectMap: Record<string, { byggherre: string | null; huvudentreprenor: string | null }> = {};
    if (projectIds.length) {
      const { data: projects } = await supabaseAdmin
        .from("projects")
        .select("id,byggherre,huvudentreprenor")
        .in("id", projectIds);
      projectMap = Object.fromEntries(
        (projects ?? []).map((p) => [p.id, { byggherre: p.byggherre, huvudentreprenor: p.huvudentreprenor }]),
      );
    }

    let ownersMap: Record<string, { email: string | null }> = {};
    if (ownerIds.length) {
      const { data: owners } = await supabaseAdmin
        .from("profiles")
        .select("id,email")
        .in("id", ownerIds);
      ownersMap = Object.fromEntries((owners ?? []).map((o) => [o.id, { email: o.email }]));
    }

    const stripe = createStripeClient(data.environment);

    return await Promise.all(
      (receipts ?? []).map(async (receipt) => {
        let stripePdfUrl = receipt.stripe_pdf_url ?? null;
        let stripeHostedInvoiceUrl = receipt.stripe_hosted_invoice_url ?? null;

        if ((!stripePdfUrl || !stripeHostedInvoiceUrl) && receipt.stripe_invoice_id?.startsWith("in_")) {
          try {
            const invoice = await stripe.invoices.retrieve(receipt.stripe_invoice_id);
            stripePdfUrl = stripePdfUrl ?? invoice.invoice_pdf ?? null;
            stripeHostedInvoiceUrl = stripeHostedInvoiceUrl ?? invoice.hosted_invoice_url ?? null;
          } catch {
            /* ignore missing/old Stripe invoices */
          }
        }

        return {
          ...receipt,
          stripe_pdf_url: stripePdfUrl,
          stripe_hosted_invoice_url: stripeHostedInvoiceUrl,
          owner_email: receipt.user_id ? ownersMap[receipt.user_id]?.email ?? null : null,
          byggherre: receipt.project_id ? projectMap[receipt.project_id]?.byggherre ?? null : null,
          huvudentreprenor: receipt.project_id ? projectMap[receipt.project_id]?.huvudentreprenor ?? null : null,
        };
      }),
    );
  });

export const adminAnalytics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { days: number }) => ({ days: Math.min(Math.max(data.days, 1), 90) }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const since = new Date(Date.now() - data.days * 24 * 60 * 60 * 1000).toISOString();

    const [viewsRes, eventsRes] = await Promise.all([
      supabaseAdmin
        .from("page_views")
        .select("path,session_id,visitor_id,referrer,user_agent,ts")
        .gte("ts", since)
        .order("ts", { ascending: false })
        .limit(10000),
      supabaseAdmin
        .from("page_events")
        .select("path,event_name,target,session_id,visitor_id,ts,meta")
        .gte("ts", since)
        .order("ts", { ascending: false })
        .limit(10000),
    ]);

    if (viewsRes.error) throw new Error(viewsRes.error.message);
    if (eventsRes.error) throw new Error(eventsRes.error.message);

    return { views: viewsRes.data ?? [], events: eventsRes.data ?? [] };
  });
