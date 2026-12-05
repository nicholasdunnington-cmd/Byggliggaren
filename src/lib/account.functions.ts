import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ACCOUNT_DELETE_WORD, accountDeleteConfirmed, accountDeletionBlock, accountDeletionBlockMessage } from "@/lib/account-deletion";

async function loadAccountFacts(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [owned, role, shared] = await Promise.all([
    supabaseAdmin.from("projects").select("id,name").eq("owner_id", userId).order("created_at", { ascending: true }),
    supabaseAdmin.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle(),
    supabaseAdmin.from("project_members").select("id", { count: "exact", head: true }).eq("user_id", userId),
  ]);
  if (owned.error || role.error || shared.error) throw new Error("Kontot kunde inte kontrolleras. Försök igen om en stund.");
  return {
    supabaseAdmin,
    ownedProjects: (owned.data ?? []).map((p) => ({ id: p.id, name: p.name })),
    isAdmin: !!role.data,
    sharedProjects: shared.count ?? 0,
  };
}

export const getMyAccountStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const facts = await loadAccountFacts(context.userId);
    return {
      ownedProjects: facts.ownedProjects,
      sharedProjects: facts.sharedProjects,
      block: accountDeletionBlock({ ownedProjects: facts.ownedProjects.length, isAdmin: facts.isAdmin }),
    };
  });

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({ confirm: z.string().max(40).refine(accountDeleteConfirmed, `Skriv ${ACCOUNT_DELETE_WORD} för att bekräfta`) })
      .parse(d),
  )
  .handler(async ({ context }) => {
    const { userId } = context;
    // Kontrolleras alltid på nytt här – sidans besked räcker inte.
    const facts = await loadAccountFacts(userId);
    const block = accountDeletionBlock({ ownedProjects: facts.ownedProjects.length, isAdmin: facts.isAdmin });
    if (block) throw new Error(accountDeletionBlockMessage(block));

    const { supabaseAdmin } = facts;
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) {
      console.error("deleteMyAccount", error.message);
      throw new Error("Kontot kunde inte raderas. Försök igen om en stund.");
    }
    // Bara kontots egna spår tas bort. Stämplingar, personer, företag och signerade
    // protokoll hör till projekten och rörs aldrig.
    await Promise.all([
      supabaseAdmin.from("profiles").delete().eq("id", userId),
      supabaseAdmin.from("project_members").delete().eq("user_id", userId),
      supabaseAdmin.from("user_notifications").delete().eq("user_id", userId),
      supabaseAdmin.from("notice_events").delete().eq("user_id", userId),
    ]);
    return { ok: true };
  });
