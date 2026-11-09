import { supabase } from "@/integrations/supabase/client";
import { updateProjectLocationSettings } from "@/lib/project-location.functions";
import { memberInvites, selectedCompanies, type CopyCompany, type CopyMember, type CopyOptions, type CopySettings } from "@/lib/project-copy-plan";

export type CopySource = { id: string; name: string; start_date: string | null; huvudentreprenor: string; org_nr: string };
export type CopyPreview = { companies: CopyCompany[]; settings: CopySettings; members: CopyMember[] };
export type CopyResult = { companies: number; people: number; settings: boolean; invites: number };

/** The signed-in owner's own Byggliggaren construction projects, newest first. */
export async function fetchCopySources(): Promise<CopySource[]> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return [];
  const { data, error } = await supabase
    .from("projects")
    .select("id, name, start_date, huvudentreprenor, org_nr")
    .eq("owner_id", session.user.id)
    .eq("site_brand", "byggliggaren")
    .eq("industry", "bygg")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as CopySource[];
}

export async function fetchCopyPreview(sourceId: string): Promise<CopyPreview> {
  const [companiesRes, projectRes, autoRes, membersRes] = await Promise.all([
    supabase
      .from("companies")
      .select("id, name, org_nr, contact_person, phone, type, employees(name, role, personal_number, phone, email, id_card_number)")
      .eq("project_id", sourceId)
      .order("name"),
    supabase
      .from("projects")
      .select("capture_location, enforce_location, location_radius_meters, phonebook_enabled")
      .eq("id", sourceId)
      .single(),
    supabase.from("project_auto_checkout").select("weekday, enabled, time_local").eq("project_id", sourceId),
    supabase.from("project_members").select("invited_email, role").eq("project_id", sourceId),
  ]);
  if (companiesRes.error) throw companiesRes.error;
  if (projectRes.error) throw projectRes.error;
  const p = projectRes.data as any;
  return {
    companies: ((companiesRes.data ?? []) as any[]).map((c) => ({
      ...c,
      employees: ((c.employees ?? []) as CopyCompany["employees"]).sort((a, b) => a.name.localeCompare(b.name, "sv")),
    })),
    settings: {
      capture_location: !!p.capture_location,
      enforce_location: !!p.enforce_location,
      location_radius_meters: Number(p.location_radius_meters) || 500,
      phonebook_enabled: !!p.phonebook_enabled,
      autoCheckout: (autoRes.data ?? []) as CopySettings["autoCheckout"],
    },
    members: (membersRes.data ?? []) as CopyMember[],
  };
}

/** Copies the chosen parts into a freshly created project, as the owner under normal access rules. */
export async function copyIntoNewProject(
  preview: CopyPreview,
  targetId: string,
  options: CopyOptions,
  owner: { id: string; email?: string | null },
): Promise<CopyResult> {
  const result: CopyResult = { companies: 0, people: 0, settings: false, invites: 0 };

  for (const c of selectedCompanies(preview.companies, options.companyIds)) {
    const { data: created, error } = await supabase
      .from("companies")
      .insert({
        project_id: targetId,
        name: c.name,
        org_nr: c.org_nr ?? "",
        contact_person: c.contact_person ?? "",
        phone: c.phone ?? "",
        type: c.type ?? "under",
      })
      .select("id")
      .single();
    if (error) throw error;
    result.companies++;
    if (c.employees.length) {
      const { error: empErr } = await supabase.from("employees").insert(
        c.employees.map((e) => ({
          company_id: created.id,
          name: e.name,
          personal_number: e.personal_number ?? "",
          phone: e.phone ?? "",
          email: e.email ?? "",
          role: e.role ?? "",
          id_card_number: e.id_card_number ?? "",
        })),
      );
      if (empErr) throw empErr;
      result.people += c.employees.length;
    }
  }

  if (options.settings) {
    const s = preview.settings;
    if (s.capture_location || s.enforce_location) {
      // Position check is recalculated for the new project's own address.
      await updateProjectLocationSettings({
        data: { projectId: targetId, captureLocation: s.capture_location, radiusMeters: s.location_radius_meters, enforceLocation: s.enforce_location },
      });
    }
    if (s.phonebook_enabled) {
      const { error } = await supabase.from("projects").update({ phonebook_enabled: true } as any).eq("id", targetId);
      if (error) throw error;
    }
    if (s.autoCheckout.length) {
      const { error } = await supabase.from("project_auto_checkout").upsert(
        s.autoCheckout.map((r) => ({ project_id: targetId, weekday: r.weekday, enabled: r.enabled, time_local: r.time_local })),
        { onConflict: "project_id,weekday" },
      );
      if (error) throw error;
    }
    result.settings = true;
  }

  if (options.members) {
    for (const m of memberInvites(preview.members, owner.email)) {
      const { error } = await supabase
        .from("project_members")
        .insert({ project_id: targetId, invited_email: m.invited_email, invited_by: owner.id, role: m.role });
      if (error && error.code !== "23505") throw error;
      if (!error) result.invites++;
    }
  }

  return result;
}
