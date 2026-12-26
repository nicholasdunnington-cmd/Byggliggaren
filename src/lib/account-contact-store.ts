import { supabase } from "@/integrations/supabase/client";
import { mergeContact, missingContactPatch, type AccountContact } from "@/lib/account-contact";

export const accountContactKey = (userId: string) => ["account-contact", userId] as const;

/** The person's own saved details plus, for empty fields, what they already gave under Entreprenadkoll's Företagsuppgifter. */
export async function readAccountContact(userId: string): Promise<{ saved: AccountContact; shown: AccountContact }> {
  const [profile, firm] = await Promise.all([
    supabase.from("profiles").select("full_name, contact_email, contact_phone").eq("id", userId).maybeSingle(),
    supabase.from("ek_accounts").select("firm_contact, firm_email, firm_phone").eq("user_id", userId).maybeSingle(),
  ]);
  if (profile.error) throw profile.error;
  const saved = mergeContact(profile.data, null);
  // Företagsuppgifterna är bara en hjälp att slippa skriva två gånger; ett läsfel där får inte stoppa sidan.
  return { saved, shown: mergeContact(profile.data, firm.error ? null : firm.data) };
}

export async function saveAccountContact(userId: string, values: AccountContact) {
  const { error } = await supabase.from("profiles").update(values).eq("id", userId);
  if (error) throw error;
}

/** After the firm details are saved: copy them to the account where it has no answer yet. Never overwrites, never blocks the save. */
export async function fillMissingAccountContact(userId: string, offered: AccountContact) {
  const { data } = await supabase.from("profiles").select("full_name, contact_email, contact_phone").eq("id", userId).maybeSingle();
  const patch = missingContactPatch(data, offered);
  if (Object.keys(patch).length) await supabase.from("profiles").update(patch).eq("id", userId);
}
