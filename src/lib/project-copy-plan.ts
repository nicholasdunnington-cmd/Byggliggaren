/** Browser-safe rules for what a new construction project inherits from an earlier one. */

export type CopyOptions = { companyIds: string[]; settings: boolean; members: boolean };

export type CopyEmployee = {
  name: string;
  role: string | null;
  personal_number: string | null;
  phone: string | null;
  email: string | null;
  id_card_number?: string | null;
};

export type CopyCompany = {
  id: string;
  name: string;
  org_nr: string | null;
  contact_person: string | null;
  phone: string | null;
  type: string | null;
  employees: CopyEmployee[];
};

export type CopySettings = {
  capture_location: boolean;
  enforce_location: boolean;
  location_radius_meters: number;
  phonebook_enabled: boolean;
  autoCheckout: { weekday: number; enabled: boolean; time_local: string }[];
};

export type CopyMember = { invited_email: string; role: string };

/** Short Swedish labels for the settings that actually differ from a fresh project. */
export function settingsSummary(s: CopySettings): string[] {
  const out: string[] = [];
  if (s.enforce_location) out.push(`Platskrav (inom ${s.location_radius_meters} m)`);
  else if (s.capture_location) out.push("Position sparas vid incheckning");
  if (s.autoCheckout.some((r) => r.enabled)) out.push("Automatisk utcheckning");
  if (s.phonebook_enabled) out.push("Telefonbok");
  return out;
}

export function selectedCompanies(companies: CopyCompany[], ids: string[]): CopyCompany[] {
  const wanted = new Set(ids);
  return companies.filter((c) => wanted.has(c.id));
}

/** Invites to recreate: never the owner themselves, one per email address. */
export function memberInvites(members: CopyMember[], ownerEmail: string | null | undefined): CopyMember[] {
  const owner = (ownerEmail ?? "").trim().toLowerCase();
  const seen = new Set<string>();
  const out: CopyMember[] = [];
  for (const m of members) {
    const email = m.invited_email.trim().toLowerCase();
    if (!email || email === owner || seen.has(email)) continue;
    seen.add(email);
    out.push({ invited_email: email, role: m.role === "viewer" ? "viewer" : "admin" });
  }
  return out;
}

/** Everything the source offers is preselected; the customer unticks what does not apply. */
export function defaultCopyOptions(companies: CopyCompany[], settings: CopySettings, members: CopyMember[]): CopyOptions {
  return {
    companyIds: companies.map((c) => c.id),
    settings: settingsSummary(settings).length > 0,
    members: members.length > 0,
  };
}
