import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ACCOUNT_DELETE_WORD, accountDeleteConfirmed, accountDeletionBlock, accountDeletionBlockMessage, accountDeletionPlan, ekSubscriptionToCancel } from "@/lib/account-deletion";

async function loadAccountFacts(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [owned, role, shared, ekAccount, ekJobs] = await Promise.all([
    supabaseAdmin.from("projects").select("id,name").eq("owner_id", userId).order("created_at", { ascending: true }),
    supabaseAdmin.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle(),
    supabaseAdmin.from("project_members").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabaseAdmin.from("ek_accounts").select("stripe_subscription_id,stripe_env,subscription_status").eq("user_id", userId).maybeSingle(),
    supabaseAdmin.from("ek_jobs").select("id", { count: "exact", head: true }).eq("owner_id", userId),
  ]);
  if (owned.error || role.error || shared.error || ekAccount.error || ekJobs.error) {
    throw new Error("Kontot kunde inte kontrolleras. Försök igen om en stund.");
  }
  return {
    supabaseAdmin,
    ownedProjects: (owned.data ?? []).map((p) => ({ id: p.id, name: p.name })),
    isAdmin: !!role.data,
    sharedProjects: shared.count ?? 0,
    ekAccount: ekAccount.data,
    ekJobCount: ekJobs.count ?? 0,
  };
}

export const getMyAccountStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const facts = await loadAccountFacts(context.userId);
    return {
      ownedProjects: facts.ownedProjects,
      sharedProjects: facts.sharedProjects,
      ekJobCount: facts.ekJobCount,
      hasActiveEkSubscription: Boolean(ekSubscriptionToCancel(facts.ekAccount)),
      block: accountDeletionBlock({ ownedProjects: facts.ownedProjects.length, isAdmin: facts.isAdmin }),
    };
  });

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        confirm: z.string().max(40).refine(accountDeleteConfirmed, `Skriv ${ACCOUNT_DELETE_WORD} för att bekräfta`),
        scope: z.enum(["all", "entreprenadkoll"]).default("all"),
      })
      .parse(d),
  )
  .handler(async ({ context, data }) => {
    const { userId } = context;
    // Kontrolleras alltid på nytt här – sidans besked räcker inte.
    const facts = await loadAccountFacts(userId);
    const plan = accountDeletionPlan({
      ownedProjects: facts.ownedProjects.length,
      isAdmin: facts.isAdmin,
      scope: data.scope,
    });
    if (plan.block) throw new Error(accountDeletionBlockMessage(plan.block));

    const { supabaseAdmin } = facts;
    const subToCancel = ekSubscriptionToCancel(facts.ekAccount);
    if (subToCancel) {
      const { createStripeClient } = await import("@/lib/stripe.server");
      try {
        await createStripeClient(subToCancel.environment).subscriptions.cancel(subToCancel.id);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (!/no such subscription|already canceled|resource_missing/i.test(msg)) {
          console.error("deleteMyAccount cancel ek subscription", msg);
          throw new Error("Abonnemanget kunde inte avslutas. Försök igen om en stund.");
        }
      }
    }

    // Kvittofoton, foton från jobben och foton på tillägg ligger i samma lagring och tas bort tillsammans.
    const [{ data: ekJobRows }, { data: ekChangeRows }] = await Promise.all([
      supabaseAdmin.from("ek_jobs").select("receipt_paths, photo_paths").eq("owner_id", userId),
      supabaseAdmin.from("ek_changes").select("photo_paths").eq("owner_id", userId),
    ]);
    const receiptPaths = [...(ekJobRows ?? []).flatMap((row) => [...(Array.isArray(row.receipt_paths) ? row.receipt_paths : []), ...(Array.isArray(row.photo_paths) ? row.photo_paths : [])]), ...(ekChangeRows ?? []).flatMap((row) => (Array.isArray(row.photo_paths) ? row.photo_paths : []))]
      .filter((p): p is string => typeof p === "string" && p.startsWith(`${userId}/`));

    if (plan.deleteAuthUser) {
      const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
      if (error) {
        console.error("deleteMyAccount", error.message);
        throw new Error("Kontot kunde inte raderas. Försök igen om en stund.");
      }
    }
    for (let i = 0; i < receiptPaths.length; i += 100) {
      await supabaseAdmin.storage.from("ek-receipts").remove(receiptPaths.slice(i, i + 100)).catch(() => undefined);
    }
    // Bara kontots egna spår tas bort. Stämplingar, personer, företag och signerade
    // protokoll hör till projekten och rörs aldrig.
    const deletes: PromiseLike<unknown>[] = [
      supabaseAdmin.from("ek_jobs").delete().eq("owner_id", userId),
      supabaseAdmin.from("ek_voice_uses").delete().eq("user_id", userId),
      supabaseAdmin.from("ek_accounts").delete().eq("user_id", userId),
    ];
    if (plan.deleteAuthUser) {
      deletes.push(
        supabaseAdmin.from("profiles").delete().eq("id", userId),
        supabaseAdmin.from("project_members").delete().eq("user_id", userId),
        supabaseAdmin.from("user_notifications").delete().eq("user_id", userId),
        supabaseAdmin.from("notice_events").delete().eq("user_id", userId),
      );
    }
    await Promise.all(deletes);
    return { ok: true, deletedAuthUser: plan.deleteAuthUser };
  });
