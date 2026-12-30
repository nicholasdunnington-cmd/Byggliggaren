import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { createStripeClient, type StripeEnv } from "@/lib/stripe.server";
import { retainVisitorRow, registrationsWithoutActivity } from "@/lib/visitor-identity";
import { fetchAnalyticsRows } from "@/lib/analytics-pagination";
import { weekActivationUpdate } from "@/lib/admin-activation";
import { isActiveEkAccount } from "@/lib/ek-billing";
import { isCountedActiveProject } from "@/lib/admin-review";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error || !data) throw new Error("Forbidden");
}

const EXCLUDED_OWNER_EMAILS = new Set(["nicholas.dunnington@gmail.com"]);

export const adminListProjects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const { data: projects, error } = await supabaseAdmin
      .from("projects")
      .select("id,name,address,owner_id,active,is_review,start_date,end_date,created_at,stripe_subscription_id,stripe_customer_id,cancel_at_period_end,current_period_end,cancel_reason,cancel_reason_note,cancel_reason_at,terms_version,terms_accepted_at,site_brand,parent_project_id")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const ownerIds = [...new Set((projects ?? []).map((p) => p.owner_id).filter(Boolean))] as string[];
    let ownersMap: Record<string, { email: string | null; full_name: string | null; is_review: boolean }> = {};
    if (ownerIds.length) {
      const { data: owners } = await supabaseAdmin
        .from("profiles")
        .select("id,email,full_name,is_review")
        .in("id", ownerIds);
      ownersMap = Object.fromEntries((owners ?? []).map((o) => [o.id, { email: o.email, full_name: o.full_name, is_review: Boolean(o.is_review) }]));
    }

    const [fortnoxResult, bokioResult] = ownerIds.length
      ? await Promise.all([
          supabaseAdmin.from("fortnox_connections").select("user_id").in("user_id", ownerIds),
          supabaseAdmin.from("bokio_connections").select("user_id").in("user_id", ownerIds),
        ])
      : [{ data: [] }, { data: [] }];
    const fortnoxOwners = new Set((fortnoxResult.data ?? []).map((row) => row.user_id));
    const bokioOwners = new Set((bokioResult.data ?? []).map((row) => row.user_id));

    // Fetch login aggregates per project
    const projectIds = (projects ?? []).map((p) => p.id);
    const loginStats: Record<string, { total: number; unique: number; lastTs: string | null }> = {};
    if (projectIds.length) {
      const { data: logins } = await supabaseAdmin
        .from("project_logins")
        .select("project_id,user_id,ts")
        .in("project_id", projectIds);
      for (const id of projectIds) loginStats[id] = { total: 0, unique: 0, lastTs: null };
      const uniqueSets: Record<string, Set<string>> = {};
      for (const row of logins ?? []) {
        const s = loginStats[row.project_id];
        if (!s) continue;
        s.total += 1;
        (uniqueSets[row.project_id] ??= new Set()).add(row.user_id);
        if (!s.lastTs || row.ts > s.lastTs) s.lastTs = row.ts;
      }
      for (const id of projectIds) loginStats[id].unique = uniqueSets[id]?.size ?? 0;
    }

    const enriched = (projects ?? []).map((p) => {
      const owner = p.owner_id ? ownersMap[p.owner_id] ?? null : null;
      const stats = loginStats[p.id] ?? { total: 0, unique: 0, lastTs: null };
      return {
        ...p,
        owner,
        login_total: stats.total,
        login_unique_users: stats.unique,
        login_last_ts: stats.lastTs,
        login_avg_per_user: stats.unique > 0 ? stats.total / stats.unique : 0,
        fortnox_connected: !!p.owner_id && fortnoxOwners.has(p.owner_id),
        bokio_connected: !!p.owner_id && bokioOwners.has(p.owner_id),
      };
    });

    // Filter: hide projects with no owner or owner is Nicholas
    return enriched.filter((p) => {
      if (!p.owner_id) return false;
      const email = p.owner?.email?.toLowerCase();
      if (email && EXCLUDED_OWNER_EMAILS.has(email)) return false;
      return true;
    });
  });

/** Flat list of every project (including admin-owned) for the superadmin overview. */
export const adminListAllProjects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const { data: projects, error } = await supabaseAdmin
      .from("projects")
      .select("id,name,address,city,industry,owner_id,active,is_review,start_date,end_date,created_at,stripe_subscription_id,cancel_at_period_end,current_period_end,cancel_reason,cancel_reason_note,cancel_reason_at,documents_addon_active,documents_addon_status,site_brand,parent_project_id")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const ownerIds = [...new Set((projects ?? []).map((p) => p.owner_id).filter(Boolean))] as string[];
    let ownersMap: Record<string, { email: string | null; full_name: string | null; is_review: boolean }> = {};
    if (ownerIds.length) {
      const { data: owners } = await supabaseAdmin
        .from("profiles")
        .select("id,email,full_name,is_review")
        .in("id", ownerIds);
      ownersMap = Object.fromEntries((owners ?? []).map((o) => [o.id, { email: o.email, full_name: o.full_name, is_review: Boolean(o.is_review) }]));
    }

    const [fortnoxResult, bokioResult] = ownerIds.length
      ? await Promise.all([
          supabaseAdmin.from("fortnox_connections").select("user_id").in("user_id", ownerIds),
          supabaseAdmin.from("bokio_connections").select("user_id").in("user_id", ownerIds),
        ])
      : [{ data: [] }, { data: [] }];
    const fortnoxOwners = new Set((fortnoxResult.data ?? []).map((row) => row.user_id));
    const bokioOwners = new Set((bokioResult.data ?? []).map((row) => row.user_id));

    return (projects ?? []).map((p) => ({
      ...p,
      owner: p.owner_id ? ownersMap[p.owner_id] ?? null : null,
      fortnox_connected: !!p.owner_id && fortnoxOwners.has(p.owner_id),
      bokio_connected: !!p.owner_id && bokioOwners.has(p.owner_id),
    }));
  });


export const adminSetProjectActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; active: boolean; freeMonth?: boolean; freeMonths?: number; freeWeek?: boolean }) => {
    if (!data.projectId) throw new Error("Missing projectId");
    if (data.freeWeek && (!data.active || data.freeMonth || data.freeMonths !== undefined)) {
      throw new Error("Välj en aktiveringsperiod åt gången.");
    }
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const update: { active: boolean; current_period_end?: string | null; cancel_at_period_end?: boolean } = { active: data.active };
    const months = data.freeMonths ?? (data.freeMonth ? 1 : 0);
    if (data.freeWeek) {
      const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
      const { data: project, error } = await admin.from("projects").select("site_brand").eq("id", data.projectId).single();
      if (error || !project) throw new Error("Projektet kunde inte hittas.");
      Object.assign(update, weekActivationUpdate(project.site_brand));
    } else if (data.active && months > 0) {
      const end = new Date();
      end.setMonth(end.getMonth() + months);
      update.current_period_end = end.toISOString();
      update.cancel_at_period_end = true;
    } else if (data.active && data.freeMonths === 0) {
      // Fritt tillsvidare – ingen betalperiod satt
      update.current_period_end = null;
      update.cancel_at_period_end = false;
    }


    const { error } = await supabaseAdmin
      .from("projects")
      .update(update)
      .eq("id", data.projectId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Markera/avmarkera ett projekt som reviewprojekt och koppla ägarens profil som review-konto. */
export const adminSetProjectReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; isReview: boolean }) => {
    if (!data.projectId) throw new Error("Missing projectId");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const { data: project, error: fetchErr } = await supabaseAdmin
      .from("projects")
      .select("owner_id")
      .eq("id", data.projectId)
      .single();
    if (fetchErr || !project) throw new Error(fetchErr?.message ?? "Projektet kunde inte hittas.");

    const { error } = await supabaseAdmin
      .from("projects")
      .update({ is_review: data.isReview })
      .eq("id", data.projectId);
    if (error) throw new Error(error.message);

    if (project.owner_id) {
      if (data.isReview) {
        const { error: profErr } = await supabaseAdmin
          .from("profiles")
          .update({ is_review: true })
          .eq("id", project.owner_id);
        if (profErr) throw new Error(profErr.message);
      } else {
        const { data: otherReview } = await supabaseAdmin
          .from("projects")
          .select("id")
          .eq("owner_id", project.owner_id)
          .eq("is_review", true)
          .limit(1);
        if (!otherReview || otherReview.length === 0) {
          const { error: profErr } = await supabaseAdmin
            .from("profiles")
            .update({ is_review: false })
            .eq("id", project.owner_id);
          if (profErr) throw new Error(profErr.message);
        }
      }
    }

    return { ok: true };
  });

/** Markera/avmarkera en besökare (konto eller anonym) som review-konto och koppla ägarens projekt. */
export const adminSetVisitorReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { visitorId?: string | null; userId?: string | null; isReview: boolean }) => {
    if (!data.visitorId && !data.userId) throw new Error("Saknar besökare eller konto");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    if (data.userId) {
      const { error: profErr } = await supabaseAdmin
        .from("profiles")
        .update({ is_review: data.isReview })
        .eq("id", data.userId);
      if (profErr) throw new Error(profErr.message);

      const { error: projErr } = await supabaseAdmin
        .from("projects")
        .update({ is_review: data.isReview })
        .eq("owner_id", data.userId);
      if (projErr) throw new Error(projErr.message);

      if (!data.isReview && data.visitorId) {
        await supabaseAdmin.from("admin_review_visitors").delete().eq("visitor_id", data.visitorId);
      }
    } else if (data.visitorId) {
      if (data.isReview) {
        const { error } = await supabaseAdmin
          .from("admin_review_visitors")
          .upsert({ visitor_id: data.visitorId }, { onConflict: "visitor_id" });
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabaseAdmin
          .from("admin_review_visitors")
          .delete()
          .eq("visitor_id", data.visitorId);
        if (error) throw new Error(error.message);
      }
    }

    return { ok: true };
  });

/** Slå på/av dokumenttillägget ("Arbetsmiljö & Dokument") manuellt utan Stripe. */
export const adminSetDocumentsAddon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { projectId: string; active: boolean; oneMonth?: boolean }) => {
    if (!data.projectId) throw new Error("Missing projectId");
    if (data.oneMonth && !data.active) throw new Error("Ogiltig aktivering");
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const monthEnd = new Date();
    monthEnd.setMonth(monthEnd.getMonth() + 1);
    const update = data.active
      ? {
          documents_addon_active: true,
          documents_addon_status: data.oneMonth ? "admin_month" : "admin_active",
          documents_addon_cancel_at_period_end: data.oneMonth === true,
          documents_addon_period_end: data.oneMonth ? monthEnd.toISOString() : null,
          documents_retention_until: null,
        }
      : {
          documents_addon_active: false,
          documents_addon_status: "admin_inactive",
          documents_addon_cancel_at_period_end: false,
        };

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
      .select("id,name,owner_id,stripe_subscription_id,stripe_customer_id,active,start_date,site_brand")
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
          trial_end: number | null;
        } = {
          status: null,
          current_period_end: null,
          amount: null,
          currency: null,
          interval: null,
          cancel_at_period_end: null,
          trial_end: null,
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
            trial_end: s.trial_end ?? null,
          };
        } catch {
          /* unreachable subscription — skip */
        }
        return {
          project_id: p.id,
          project_name: p.name,
          active: p.active,
          start_date: (p as any).start_date ?? null,
          site_brand: (p as any).site_brand ?? "byggliggaren",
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
      .select("id,receipt_number,project_id,project_name,user_id,amount,currency,stripe_invoice_id,stripe_pdf_url,stripe_hosted_invoice_url,period_start,period_end,created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);

    const projectIds = [...new Set((receipts ?? []).map((r) => r.project_id).filter(Boolean))] as string[];
    const ownerIds = [...new Set((receipts ?? []).map((r) => r.user_id).filter(Boolean))] as string[];

    let projectMap: Record<string, { byggherre: string | null; huvudentreprenor: string | null; site_brand: string }> = {};
    if (projectIds.length) {
      const { data: projects } = await supabaseAdmin
        .from("projects")
        .select("id,byggherre,huvudentreprenor,site_brand")
        .in("id", projectIds);
      projectMap = Object.fromEntries(
        (projects ?? []).map((p) => [p.id, { byggherre: p.byggherre, huvudentreprenor: p.huvudentreprenor, site_brand: p.site_brand }]),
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
          site_brand: (receipt.project_id ? projectMap[receipt.project_id]?.site_brand : null) ?? "byggliggaren",
        };
      }),
    );
  });

function normalizeName(s: string | null | undefined): string {
  if (!s) return "";
  // Strip parenthesized parts and lowercase, collapse whitespace
  return s.replace(/\([^)]*\)/g, "").trim().toLowerCase().replace(/\s+/g, " ");
}

export const adminListUsersWithoutProjects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const { data: profiles, error } = await supabaseAdmin
      .from("profiles")
      .select("id,email,full_name,created_at")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    // Senaste inloggning per konto (auth.last_sign_in_at)
    const lastLogin = new Map<string, string>();
    for (let page = 1; page <= 20; page++) {
      const { data, error: authErr } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
      if (authErr) throw new Error(authErr.message);
      const users = data?.users ?? [];
      for (const u of users) {
        const ts = (u as any).last_sign_in_at ?? null;
        if (ts) lastLogin.set(u.id, ts);
      }
      if (users.length < 200) break;
    }

    const { data: projects } = await supabaseAdmin
      .from("projects")
      .select("owner_id");
    const ownerIds = new Set((projects ?? []).map((p) => p.owner_id).filter(Boolean));

    // Exclude anyone who is registered as a worker (employee) in the system
    const { data: employees } = await supabaseAdmin
      .from("employees")
      .select("name");
    const workerNames = new Set((employees ?? []).map((e) => normalizeName(e.name)).filter(Boolean));

    return (profiles ?? []).filter((p) => {
      if (ownerIds.has(p.id)) return false;
      const email = p.email?.toLowerCase();
      if (email && EXCLUDED_OWNER_EMAILS.has(email)) return false;
      // Filter out workers (they registered but are not prospective project creators)
      const nm = normalizeName(p.full_name);
      if (nm && workerNames.has(nm)) return false;
      return true;
    }).map((p) => ({
      ...p,
      last_login: lastLogin.get(p.id) ?? null,
    }));
  });

export const adminListWorkers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const { data: employees, error } = await supabaseAdmin
      .from("employees")
      .select("id,name,role,company_id,created_at,companies(id,name,project_id,projects(id,name,active))")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const employeeIds = (employees ?? []).map((e: any) => e.id);
    const lastByEmployee: Record<string, { ts: string; type: string }> = {};
    if (employeeIds.length) {
      // Fetch recent check-ins in chunks to avoid overly long IN lists
      const chunkSize = 200;
      for (let i = 0; i < employeeIds.length; i += chunkSize) {
        const chunk = employeeIds.slice(i, i + chunkSize);
        const { data: rows } = await supabaseAdmin
          .from("check_ins")
          .select("employee_id,ts,type")
          .in("employee_id", chunk)
          .order("ts", { ascending: false });
        for (const r of rows ?? []) {
          const eid = (r as any).employee_id as string;
          if (!lastByEmployee[eid]) lastByEmployee[eid] = { ts: (r as any).ts, type: (r as any).type };
        }
      }
    }

    return (employees ?? []).map((e: any) => ({
      id: e.id,
      name: e.name,
      role: e.role,
      created_at: e.created_at,
      company_name: e.companies?.name ?? null,
      project_id: e.companies?.projects?.id ?? null,
      project_name: e.companies?.projects?.name ?? null,
      project_active: e.companies?.projects?.active ?? null,
      last_check_in_ts: lastByEmployee[e.id]?.ts ?? null,
      last_check_in_type: lastByEmployee[e.id]?.type ?? null,
    }));
  });


export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { targetUserId: string; confirmEmail: string; confirmPhrase: string }) => {
    if (!data.targetUserId) throw new Error("Missing targetUserId");
    if (!data.confirmEmail) throw new Error("Missing confirmEmail");
    if (data.confirmPhrase !== "RADERA PERMANENT") {
      throw new Error('Skriv "RADERA PERMANENT" för att bekräfta');
    }
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    if (data.targetUserId === userId) {
      throw new Error("Du kan inte radera ditt eget konto");
    }

    // Verify email matches
    const { data: profile, error: profErr } = await supabaseAdmin
      .from("profiles")
      .select("id,email")
      .eq("id", data.targetUserId)
      .maybeSingle();
    if (profErr) throw new Error(profErr.message);
    if (!profile) throw new Error("Användaren finns inte");
    if ((profile.email ?? "").toLowerCase() !== data.confirmEmail.toLowerCase()) {
      throw new Error("E-postadressen matchar inte");
    }

    // Block deleting admins
    const { data: targetRole } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", data.targetUserId)
      .eq("role", "admin")
      .maybeSingle();
    if (targetRole) throw new Error("Kan inte radera en annan admin");

    // Block if user owns any project (data preservation for Skatteverket)
    const { data: ownedProjects } = await supabaseAdmin
      .from("projects")
      .select("id")
      .eq("owner_id", data.targetUserId)
      .limit(1);
    if (ownedProjects && ownedProjects.length > 0) {
      throw new Error("Användaren äger projekt – inaktivera projekten först (arkivkravet).");
    }

    const { error: delErr } = await supabaseAdmin.auth.admin.deleteUser(data.targetUserId);
    if (delErr) throw new Error(delErr.message);

    await supabaseAdmin.from("profiles").delete().eq("id", data.targetUserId);
    return { ok: true };
  });

export const adminAnalytics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { days: number }) => ({ days: Math.min(Math.max(data.days, 1), 90) }))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const since = new Date(Date.now() - data.days * 24 * 60 * 60 * 1000).toISOString();

    const [viewsRes, eventsRes, registrationsRes, reviewVisitorsRes] = await Promise.all([
      fetchAnalyticsRows<any>((from, to) => (supabaseAdmin as any)
        .from("page_views")
        .select("path,session_id,visitor_id,referrer,user_agent,ts,user_id,platform,country,city,region,as_org,site")
        .gte("ts", since)
        .order("ts", { ascending: false })
        .order("id", { ascending: false })
        .range(from, to)),

      fetchAnalyticsRows<any>((from, to) => (supabaseAdmin as any)
        .from("page_events")
        .select("path,event_name,target,session_id,visitor_id,ts,meta,user_id,platform,site")
        .gte("ts", since)
        .order("ts", { ascending: false })
        .order("id", { ascending: false })
        .range(from, to)),
      fetchAnalyticsRows((from, to) => supabaseAdmin.from("profiles")
        .select("id,email,full_name,created_at,is_review")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, to)),
      supabaseAdmin.from("admin_review_visitors").select("visitor_id"),
    ]);

    const userIds = new Set<string>();
    for (const v of viewsRes.data ?? []) if ((v as any).user_id) userIds.add((v as any).user_id);
    for (const e of eventsRes.data ?? []) if ((e as any).user_id) userIds.add((e as any).user_id);

    let ownerIds = new Set<string>();
    let profiles: Record<
      string,
      {
        email: string | null;
        full_name: string | null;
        is_admin: boolean;
        is_review: boolean;
        has_active_project: boolean;
        has_project: boolean;
        industry: string | null;
      }
    > = {};
    if (userIds.size > 0) {
      const ids = [...userIds];
      const [profileRes, rolesRes, projectsRes] = await Promise.all([
        supabaseAdmin.from("profiles").select("id,email,full_name,is_review").in("id", ids),
        supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin").in("user_id", ids),
        supabaseAdmin.from("projects").select("owner_id,active,industry,is_review").in("owner_id", ids),
      ]);
      const adminIds = new Set((rolesRes.data ?? []).map((r: any) => r.user_id));
      ownerIds = new Set((projectsRes.data ?? []).map((p: any) => p.owner_id));
      const reviewProjectOwners = new Set(
        (projectsRes.data ?? []).filter((p: any) => p.is_review).map((p: any) => p.owner_id),
      );
      const activeOwners = new Set(
        (projectsRes.data ?? []).filter((p: any) => p.active && !p.is_review).map((p: any) => p.owner_id),
      );
      // Bransch per ägare — projekt utan angiven bransch räknas som bygg (äldre data)
      const industryByOwner = new Map<string, string>();
      for (const p of (projectsRes.data ?? []) as any[]) {
        if (!p.owner_id) continue;
        if (!industryByOwner.has(p.owner_id)) {
          industryByOwner.set(p.owner_id, (p.industry as string) || "bygg");
        }
      }
      profiles = Object.fromEntries(
        (profileRes.data ?? []).map((p) => [
          p.id as string,
          {
            email: p.email as string | null,
            full_name: p.full_name as string | null,
            is_admin: adminIds.has(p.id as string),
            is_review: Boolean(p.is_review) || reviewProjectOwners.has(p.id as string),
            has_active_project: activeOwners.has(p.id as string),
            has_project: ownerIds.has(p.id as string),
            industry: industryByOwner.get(p.id as string) ?? null,
          },
        ]),
      );
    }


    // Exkludera superadmin (Nicholas) helt från besökslogg och statistik
    const excludedUserIds = new Set(
      Object.entries(profiles)
        .filter(([, p]) => p.email && EXCLUDED_OWNER_EMAILS.has(p.email.toLowerCase()))
        .map(([id]) => id),
    );

    let views = viewsRes.data ?? [];
    let events = eventsRes.data ?? [];

    if (excludedUserIds.size > 0) {
      // Ta även bort anonyma rader från samma enhet/session
      const excludedVisitors = new Set<string>();
      const excludedSessions = new Set<string>();
      for (const r of [...views, ...events] as any[]) {
        if (r.user_id && excludedUserIds.has(r.user_id)) {
          if (r.visitor_id) excludedVisitors.add(r.visitor_id);
          if (r.session_id) excludedSessions.add(r.session_id);
        }
      }
      const keep = (r: any) =>
        !(r.user_id && excludedUserIds.has(r.user_id)) &&
        !(r.visitor_id && excludedVisitors.has(r.visitor_id)) &&
        !(r.session_id && excludedSessions.has(r.session_id));
      views = views.filter(keep);
      events = events.filter(keep);
      for (const id of excludedUserIds) delete profiles[id];
    }

    // Exkludera alla som checkar in/ut på en arbetsplats (arbetare) – de räknas
    // inte som besöksstatistik. Projektregistrerade ägare behålls i loggen men
    // markeras i UI:t med egen färgad ring.
    {
      const projectUserIds = new Set<string>(ownerIds);
      if (userIds.size > 0) {
        const { data: members } = await supabaseAdmin
          .from("project_members")
          .select("user_id")
          .in("user_id", [...userIds]);
        for (const m of members ?? []) if ((m as any).user_id) projectUserIds.add((m as any).user_id);
      }

      const excludedVisitors = new Set<string>();
      const excludedSessions = new Set<string>();
      for (const r of [...views, ...events] as any[]) {
        if (!String(r.path ?? "").startsWith("/checkin")) continue;
        if (r.user_id && projectUserIds.has(r.user_id)) continue;
        if (r.visitor_id) excludedVisitors.add(r.visitor_id);
        if (r.session_id) excludedSessions.add(r.session_id);
      }

      const keep = (r: any) => {
        if (r.user_id && projectUserIds.has(r.user_id)) return true;
        return retainVisitorRow(r, excludedVisitors, excludedSessions);
      };
      views = views.filter(keep);
      events = events.filter(keep);
    }



    const unlinkedRegistrations = registrationsWithoutActivity(
      registrationsRes.data ?? [], [...views, ...events], EXCLUDED_OWNER_EMAILS,
    );
    const reviewVisitorIds = (reviewVisitorsRes.data ?? []).map((r) => r.visitor_id as string);
    return { views, events, profiles, unlinkedRegistrations, reviewVisitorIds };
  });



export const adminOverviewStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    const [profilesRes, projectsRes, ekRes] = await Promise.all([
      supabaseAdmin.from("profiles").select("id,email,is_review"),
      supabaseAdmin.from("projects").select("owner_id,active,parent_project_id,is_review"),
      supabaseAdmin.from("ek_accounts").select("user_id,trial_ends_at,subscription_status,current_period_end,cancel_at_period_end,stripe_env"),
    ]);

    const excludedIds = new Set(
      (profilesRes.data ?? [])
        .filter((p) => p.email && EXCLUDED_OWNER_EMAILS.has(p.email.toLowerCase()))
        .map((p) => p.id as string),
    );
    const reviewUserIds = new Set(
      (profilesRes.data ?? [])
        .filter((p) => Boolean(p.is_review))
        .map((p) => p.id as string),
    );

    const registeredUsers = (profilesRes.data ?? []).filter((p) => !excludedIds.has(p.id as string)).length;

    // Extra verksamhetsställen ingår i huvudverksamhetens abonnemang och räknas inte som egna projekt.
    const projects = (projectsRes.data ?? []).filter(
      (p) => p.owner_id && !excludedIds.has(p.owner_id as string) && !p.parent_project_id,
    );
    const now = Date.now();
    // Ett aktivt Entreprenadkoll-konto (provmånad eller betalande) räknas som ett aktivt projekt.
    const activeEk = (ekRes.data ?? []).filter(
      (a) =>
        a.user_id &&
        !excludedIds.has(a.user_id as string) &&
        !reviewUserIds.has(a.user_id as string) &&
        isActiveEkAccount(a, now),
    );
    const activeProjectRows = projects.filter((p) =>
      isCountedActiveProject({
        active: p.active,
        is_review: p.is_review,
        owner_is_review: p.owner_id ? reviewUserIds.has(p.owner_id as string) : false,
      }),
    );
    const activeProjects = activeProjectRows.length + activeEk.length;
    const usersWithActiveProjects = new Set([
      ...activeProjectRows.map((p) => p.owner_id as string),
      ...activeEk.map((a) => a.user_id as string),
    ]).size;

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const { data: logins } = await supabaseAdmin
      .from("project_logins")
      .select("user_id")
      .gte("ts", startOfDay.toISOString());
    const loginsToday = (logins ?? []).filter((l) => !excludedIds.has(l.user_id as string)).length;

    // Arbetares incheckningar senaste 30 dagarna
    const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const { data: recentCheckIns } = await supabaseAdmin
      .from("check_ins")
      .select("employee_id,ts")
      .eq("type", "in")
      .gte("ts", monthAgo);
    const workersLastMonth = new Set(
      (recentCheckIns ?? []).map((c) => c.employee_id as string),
    ).size;

    // Snitt incheckningar per dag senaste 7 dagarna
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const last7 = (recentCheckIns ?? []).filter(
      (c) => new Date(c.ts as string).getTime() >= sevenDaysAgo,
    ).length;
    const workerLoginsPerDay = Math.round((last7 / 7) * 10) / 10;

    return {
      registeredUsers,
      activeProjects,
      usersWithActiveProjects,
      loginsToday,
      workersLastMonth,
      workerLoginsPerDay,
    };
  });

// ---------------------------------------------------------------------------
// Rensning av inaktiva konton
// Ett konto får raderas när:
//  - senaste inloggning (och kontoskapande) är äldre än 3 månader
//  - personen inte är registrerad som arbetare på något projekt
//  - personen inte är inbjuden/medlem på något projekt
//  - personen inte äger något aktivt projekt
//  - eventuella egna, avslutade projekt är äldre än 2 år (arkivkravet)
// ---------------------------------------------------------------------------

const INACTIVE_MONTHS = 3;
const RETENTION_YEARS = 2;

export type InactiveUserRow = {
  id: string;
  email: string | null;
  full_name: string | null;
  created_at: string;
  last_activity_at: string | null;
  owned_projects: number;
};

async function collectInactiveUsers(currentUserId: string) {
  const now = Date.now();
  const inactiveBefore = now - INACTIVE_MONTHS * 30 * 24 * 3600 * 1000;
  const retentionBefore = now - RETENTION_YEARS * 365 * 24 * 3600 * 1000;

  // 1. Alla auth-användare med senaste inloggning
  const authUsers: Array<{ id: string; email: string | null; last_sign_in_at: string | null; created_at: string }> = [];
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    const users = data?.users ?? [];
    for (const u of users) {
      authUsers.push({
        id: u.id,
        email: u.email ?? null,
        last_sign_in_at: (u as any).last_sign_in_at ?? null,
        created_at: u.created_at,
      });
    }
    if (users.length < 200) break;
  }

  const [{ data: profiles }, { data: logins }, { data: roles }, { data: projects }, { data: members }, { data: employees }] =
    await Promise.all([
      supabaseAdmin.from("profiles").select("id,email,full_name,created_at"),
      supabaseAdmin.from("project_logins").select("user_id,ts"),
      supabaseAdmin.from("user_roles").select("user_id,role"),
      supabaseAdmin.from("projects").select("id,owner_id,active,end_date,created_at,documents_retention_until"),
      supabaseAdmin.from("project_members").select("user_id,invited_email"),
      supabaseAdmin.from("employees").select("email,name"),
    ]);

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
  const adminIds = new Set((roles ?? []).filter((r) => r.role === "admin").map((r) => r.user_id));

  const lastLogin = new Map<string, number>();
  for (const row of logins ?? []) {
    if (!row.user_id) continue;
    const ts = new Date(row.ts).getTime();
    if (!lastLogin.has(row.user_id) || ts > (lastLogin.get(row.user_id) as number)) lastLogin.set(row.user_id, ts);
  }

  const memberIds = new Set((members ?? []).map((m) => m.user_id).filter(Boolean) as string[]);
  const memberEmails = new Set((members ?? []).map((m) => (m.invited_email ?? "").toLowerCase()).filter(Boolean));
  const workerEmails = new Set((employees ?? []).map((e) => (e.email ?? "").toLowerCase()).filter(Boolean));
  const workerNames = new Set((employees ?? []).map((e) => normalizeName(e.name)).filter(Boolean));

  const ownedByUser = new Map<string, typeof projects>();
  for (const p of projects ?? []) {
    if (!p.owner_id) continue;
    const list = ownedByUser.get(p.owner_id) ?? [];
    list.push(p);
    ownedByUser.set(p.owner_id, list as any);
  }

  const rows: InactiveUserRow[] = [];
  for (const u of authUsers) {
    if (u.id === currentUserId) continue;
    if (adminIds.has(u.id)) continue;
    const email = (u.email ?? profileMap.get(u.id)?.email ?? "").toLowerCase();
    if (email && EXCLUDED_OWNER_EMAILS.has(email)) continue;

    // Aktivitet: inloggning i auth, projektinloggning eller kontoskapande
    const activity = Math.max(
      u.last_sign_in_at ? new Date(u.last_sign_in_at).getTime() : 0,
      lastLogin.get(u.id) ?? 0,
      new Date(u.created_at).getTime(),
    );
    if (activity > inactiveBefore) continue;

    // Arbetare på projekt
    if (email && workerEmails.has(email)) continue;
    const nm = normalizeName(profileMap.get(u.id)?.full_name ?? null);
    if (nm && workerNames.has(nm)) continue;

    // Medlem/inbjuden på projekt
    if (memberIds.has(u.id)) continue;
    if (email && memberEmails.has(email)) continue;

    // Egna projekt: inget aktivt, och avslutade måste vara äldre än 2 år
    const owned = (ownedByUser.get(u.id) ?? []) as Array<{
      active: boolean;
      end_date: string | null;
      created_at: string;
      documents_retention_until: string | null;
    }>;
    let blocked = false;
    for (const p of owned) {
      if (p.active) { blocked = true; break; }
      if (p.documents_retention_until && new Date(p.documents_retention_until).getTime() > now) { blocked = true; break; }
      const ended = p.end_date ? new Date(p.end_date).getTime() : new Date(p.created_at).getTime();
      if (ended > retentionBefore) { blocked = true; break; }
    }
    if (blocked) continue;

    rows.push({
      id: u.id,
      email: u.email ?? profileMap.get(u.id)?.email ?? null,
      full_name: profileMap.get(u.id)?.full_name ?? null,
      created_at: u.created_at,
      last_activity_at: activity ? new Date(activity).toISOString() : null,
      owned_projects: owned.length,
    });
  }

  rows.sort((a, b) => (a.last_activity_at ?? "").localeCompare(b.last_activity_at ?? ""));
  return rows;
}

export const adminListInactiveUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    return collectInactiveUsers(userId);
  });

export const adminPurgeInactiveUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { confirmPhrase: string; userIds?: string[] }) => {
    if (data.confirmPhrase !== "RADERA INAKTIVA") {
      throw new Error('Skriv "RADERA INAKTIVA" för att bekräfta');
    }
    return data;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);

    // Räkna alltid om behörigheten på servern – aldrig lita på klientens lista.
    const eligible = await collectInactiveUsers(userId);
    const allowed = new Set(eligible.map((u) => u.id));
    const targets = data.userIds?.length ? data.userIds.filter((id) => allowed.has(id)) : eligible.map((u) => u.id);

    let deleted = 0;
    const failed: Array<{ id: string; message: string }> = [];
    for (const id of targets) {
      const { error } = await supabaseAdmin.auth.admin.deleteUser(id);
      if (error) {
        failed.push({ id, message: error.message });
        continue;
      }
      await supabaseAdmin.from("profiles").delete().eq("id", id);
      deleted++;
    }
    return { deleted, skipped: (data.userIds?.length ?? eligible.length) - targets.length, failed };
  });

