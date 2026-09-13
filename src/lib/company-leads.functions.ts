import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (!data) throw new Error("Forbidden");
}

export interface LeadRow {
  id: string;
  company_name: string;
  email: string | null;
  website: string | null;
  phone: string | null;
  city: string | null;
  region: string | null;
  industry: string | null;
  size_hint: string | null;
  source_url: string | null;
  status: string;
  last_emailed_at: string | null;
  created_at: string;
}

const LEAD_COLUMNS =
  "id,company_name,email,website,phone,city,region,industry,size_hint,source_url,status,last_emailed_at,created_at";

export const adminListCompanyLeads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { data, error } = await context.supabase
      .from("company_leads")
      .select(LEAD_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as Array<LeadRow> };
  });

export const adminSearchCompanyLeads = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { industry: string; location: string; size: string; limit?: number }) => ({
    industry: String(input.industry ?? "").slice(0, 120) || "byggföretag och byggentreprenörer",
    location: String(input.location ?? "").slice(0, 120),
    size: String(input.size ?? "").slice(0, 120),
    limit: Math.min(Math.max(Number(input.limit ?? 10), 1), 20),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { findCandidateCompanies, extractContactFromSite } = await import(
      "@/lib/company-leads.server"
    );

    const candidates = await findCandidateCompanies(data);
    let saved = 0;
    let withoutEmail = 0;
    let duplicates = 0;

    for (const candidate of candidates) {
      const contact = await extractContactFromSite(candidate.website);
      if (!contact.email) {
        withoutEmail += 1;
        continue;
      }
      const { error } = await context.supabase.from("company_leads").insert({
        company_name: candidate.company_name,
        email: contact.email,
        website: candidate.website,
        phone: contact.phone,
        city: candidate.city,
        region: data.location || null,
        industry: data.industry,
        size_hint: candidate.size_hint,
        source_url: contact.sourceUrl,
        created_by: context.userId,
      });
      if (error) {
        if (error.code === "23505" || error.code === "23514" || /duplicate/i.test(error.message)) {
          duplicates += 1;
        } else {
          console.error("lead insert failed", error.message);
        }
        continue;
      }
      saved += 1;
    }

    return { checked: candidates.length, saved, withoutEmail, duplicates };
  });

export const adminUpdateCompanyLead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string; status?: string; markEmailed?: boolean }) => input)
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const patch: { status?: string; last_emailed_at?: string } = {};
    if (data.status) patch.status = data.status.slice(0, 40);
    if (data.markEmailed) patch.last_emailed_at = new Date().toISOString();
    if (Object.keys(patch).length === 0) return { ok: true };
    const { error } = await context.supabase
      .from("company_leads")
      .update(patch)
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDeleteCompanyLead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { id: string }) => input)
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("company_leads").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
