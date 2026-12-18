import { BUNDLE_ENDING_STATUS } from "@/lib/addon-bundle";
import { authorizeScheduledHook } from "@/lib/scheduled-hook.server";
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { createStripeClient, type StripeEnv } from "@/lib/stripe.server";
import { scheduleDocumentsCancellation, scheduleProjectCancellation } from "@/lib/project-cancellation.server";
import type { Database } from "@/integrations/supabase/types";
import { documentRetentionUntil } from "@/lib/document-retention";
import { isDueForLedgerPurge, ledgerPurgeCreatedBefore, LEDGER_PURGE_MAX_PER_RUN } from "@/lib/ledger-retention";

let _sb: ReturnType<typeof createClient<Database>> | null = null;
function sb() {
  if (!_sb) {
    _sb = createClient<Database>(
      process.env['SUPABASE_URL']!,
      process.env['SUPABASE_SERVICE_ROLE_KEY']!,
    );
  }
  return _sb;
}

async function scheduleCancel(project: { stripe_subscription_id: string; documents_addon_subscription_id: string | null }) {
  const envs: StripeEnv[] = ["live", "sandbox"];
  for (const env of envs) {
    try {
      const stripe = createStripeClient(env);
      const update = await scheduleProjectCancellation(stripe, project);
      return { env, update };
    } catch (e) {
      // Try next env
      continue;
    }
  }
  return null;
}

export const Route = createFileRoute("/api/public/hooks/expire-projects")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authorizeScheduledHook(request, "expire-projects");
        if (denied) return denied;
        const nowIso = new Date().toISOString();
        const today = nowIso.slice(0, 10);

        // 1) Schedule Stripe cancellation for projects past end_date.
        const { data: toCancelRows, error: cancelErr } = await (sb().from("projects") as any)
          .select("id, name, end_date, stripe_subscription_id, documents_addon_subscription_id, cancel_at_period_end, active")
          .eq("active", true)
          .eq("cancel_at_period_end", false)
          .not("stripe_subscription_id", "is", null)
          .not("end_date", "is", null)
          .lt("end_date", today);

        if (cancelErr) {
          console.error("expire-projects cancel query error", cancelErr);
          return new Response(JSON.stringify({ error: cancelErr.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        const toCancel = (toCancelRows as Array<{
          id: string;
          stripe_subscription_id: string;
          documents_addon_subscription_id: string | null;
        }>) ?? [];

        const cancelResults: Array<{ id: string; ok: boolean; env?: string; error?: string }> = [];
        for (const p of toCancel) {
          const r = await scheduleCancel(p);
          if (r) {
            cancelResults.push({ id: p.id, ok: true, env: r.env });
            await (sb().from("projects") as any)
              .update(r.update)
              .eq("id", p.id);
          } else {
            cancelResults.push({ id: p.id, ok: false, error: "Stripe update failed in both envs" });
          }
        }

        // 2) Frys projekt där respitperioden (5 dagar efter nekad betalning)
        // har löpt ut. Historik behålls (SKV-fil m.m. kan hämtas), men
        // in-/utcheckning stoppas. Prenumerationen avslutas i Stripe så att en
        // eventuell återaktivering sker till ordinarie pris på hemsidan.
        const { data: graceRows, error: graceErr } = await (sb().from("projects") as any)
          .select("id, name, owner_id, stripe_subscription_id, payment_failed_count, payment_grace_until, payment_failed_invoice_url")
          .eq("active", true)
          .gte("payment_failed_count", 1)
          .not("payment_grace_until", "is", null)
          .lte("payment_grace_until", nowIso);

        if (graceErr) console.error("expire-projects grace query error", graceErr);

        const frozen: string[] = [];
        for (const p of ((graceRows as Array<{
          id: string;
          name: string | null;
          owner_id: string | null;
          stripe_subscription_id: string | null;
          payment_failed_count: number;
        }>) ?? [])) {
          // Sista påminnelsen (dag 5) innan projektet fryses.
          if (p.owner_id) {
            try {
              const { sendPaymentFailedEmail } = await import("@/lib/payment-failed-email.server");
              await sendPaymentFailedEmail({
                projectId: p.id,
                projectName: p.name,
                ownerId: p.owner_id,
                invoiceId: "grace-day5",
                attempt: p.payment_failed_count ?? 1,
                stage: "final",
              });
            } catch (e) {
              console.error("expire-projects final reminder failed", p.id, e);
            }
          }

          if (p.stripe_subscription_id) {
            for (const env of ["live", "sandbox"] as StripeEnv[]) {
              try {
                await createStripeClient(env).subscriptions.cancel(p.stripe_subscription_id);
                break;
              } catch {
                continue;
              }
            }
          }

          const { error: freezeErr } = await (sb().from("projects") as any)
            .update({
              active: false,
              stripe_subscription_id: null,
              cancel_at_period_end: false,
              current_period_end: null,
              payment_grace_until: null,
            })
            .eq("id", p.id);
          if (freezeErr) console.error("expire-projects freeze error", p.id, freezeErr);
          else frozen.push(p.id);
        }

        // 3) Deactivate projects where the paid period has expired.
        // Data (check_ins, employees, companies) is retained — Skatteverkets
        // arkiveringskrav (2 år) påverkas inte; bara active=false så QR/
        // incheckning stoppas.

        const { data: expiredRows, error: expErr } = await (sb().from("projects") as any)
          .select("id, name, current_period_end, end_date, payment_grace_until")
          .eq("active", true)
          .or(
            `current_period_end.lt.${nowIso},and(current_period_end.is.null,end_date.lt.${today})`,
          );

        if (expErr) {
          console.error("expire-projects expired query error", expErr);
          return new Response(JSON.stringify({ error: expErr.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        // Projekt med aktiv respitperiod (nekad betalning) hålls aktiva 5 dagar.
        const expired = ((expiredRows as Array<{ id: string; payment_grace_until: string | null }>) ?? [])
          .filter((p) => !(p.payment_grace_until && new Date(p.payment_grace_until) > new Date(nowIso)));
        const deactivated: string[] = [];
        for (const p of expired) {
          const { error: updErr } = await (sb().from("projects") as any)
            .update({ active: false })
            .eq("id", p.id);
          if (updErr) {
            console.error("expire-projects deactivate error", p.id, updErr);
          } else {
            deactivated.push(p.id);
          }
        }

        // 3b) Tidsbegränsat dokumenttillägg aktiverat i superadmin (1 mån).
        const { error: addonErr } = await (sb().from("projects") as any)
          .update({ documents_addon_active: false, documents_addon_status: "admin_inactive", documents_addon_cancel_at_period_end: false })
          .eq("documents_addon_status", "admin_month")
          .eq("documents_addon_active", true)
          .lt("documents_addon_period_end", nowIso);
        if (addonErr) console.error("expire-projects addon expiry error", addonErr);

        // 3c) Tillägg som sagts upp ur ett gemensamt abonnemang: åtkomsten upphör
        // när den redan betalda perioden är slut, och dokumenten sparas i 30 dagar.
        const { error: bundleErr } = await (sb().from("projects") as any)
          .update({ documents_addon_active: false, documents_addon_status: "canceled", documents_addon_cancel_at_period_end: false, documents_retention_until: documentRetentionUntil(Date.now()) })
          .eq("documents_addon_status", BUNDLE_ENDING_STATUS)
          .eq("documents_addon_active", true)
          .lt("documents_addon_period_end", nowIso);
        if (bundleErr) console.error("expire-projects bundled addon expiry error", bundleErr);

        // Reconcile portal/deletion/expiry paths and retry failed add-on cancellations.
        const { data: orphanAddons, error: orphanError } = await sb().from("projects")
          .select("id,documents_addon_subscription_id")
          .not("documents_addon_subscription_id", "is", null)
          .eq("documents_addon_cancel_at_period_end", false)
          .or("active.eq.false,cancel_at_period_end.eq.true");
        if (orphanError) throw new Error(orphanError.message);
        for (const p of orphanAddons ?? []) {
          let canceled = false;
          for (const env of ["live", "sandbox"] as StripeEnv[]) {
            try {
              const update = await scheduleDocumentsCancellation(createStripeClient(env), p.documents_addon_subscription_id as string);
              if (update) {
                const { error } = await sb().from("projects").update(update).eq("id", p.id);
                if (error) throw new Error(error.message);
              }
              canceled = true;
              break;
            } catch { /* retry in the correct environment, then on the next scheduled run */ }
          }
          if (!canceled) console.error("expire-projects documents cancellation failed", p.id);
        }

        // 4) Arbetsmiljö & Dokument: starta 30 dagars retention när projektet
        // avslutas, och radera filerna permanent när perioden löpt ut.
        const retentionUntil = documentRetentionUntil(Date.now());
        const { data: inactiveWithDocs } = await (sb().from("projects") as any)
          .select("id")
          .eq("active", false)
          .is("documents_retention_until", null);
        let retentionStarted = 0;
        for (const p of ((inactiveWithDocs as Array<{ id: string }>) ?? [])) {
          const { data: docs } = await (sb().from("project_documents") as any)
            .select("id")
            .eq("project_id", p.id)
            .limit(1);
          const { data: diary } = await sb().from("project_diary_entries").select("id").eq("project_id", p.id).limit(1);
          const { data: rounds } = await sb().from("safety_rounds").select("id").eq("project_id", p.id).limit(1);
          if (!((docs as any[]) ?? []).length && !diary?.length && !rounds?.length) continue;
          await (sb().from("projects") as any)
            .update({ documents_retention_until: retentionUntil })
            .eq("id", p.id);
          retentionStarted++;
        }

        const { data: purgeProjects } = await (sb().from("projects") as any)
          .select("id")
          .not("documents_retention_until", "is", null)
          .lte("documents_retention_until", nowIso);
        let documentsPurged = 0;
        for (const p of ((purgeProjects as Array<{ id: string }>) ?? [])) {
          const { data: docs } = await (sb().from("project_documents") as any)
            .select("id, storage_path")
            .eq("project_id", p.id);
          const { data: acceptedPlans, error: acceptedPlansError } = await sb().from("safety_plan_acceptances")
            .select("document_version").eq("project_id", p.id);
          if (acceptedPlansError) throw new Error("Kunde inte kontrollera arbetsmiljöplanernas gallring");
          const currentPaths = ((docs as Array<{ storage_path: string | null }>) ?? [])
            .map((d) => d.storage_path)
            .filter((v): v is string => Boolean(v));
          const versionPaths = ((acceptedPlans as Array<{ document_version: string }> | null) ?? []).map((r) => r.document_version);
          const paths = Array.from(new Set([...currentPaths, ...versionPaths]));
          if (paths.length) {
            await sb().storage.from("project-documents").remove(paths);
          }
          await (sb().from("project_documents") as any).delete().eq("project_id", p.id);
          documentsPurged += paths.length;
          const { data: entries, error: diaryError } = await sb().from("project_diary_entries").select("photos").eq("project_id", p.id);
          if (diaryError) throw new Error(diaryError.message);
          const diaryPaths = (entries ?? []).flatMap(e => Array.isArray(e.photos) ? e.photos.filter((v): v is string => typeof v === "string") : []);
          if (diaryPaths.length) {
            const { error } = await sb().storage.from("project-diary").remove(diaryPaths);
            if (error) throw new Error(error.message);
          }
          const { error: purgeDiaryError } = await sb().from("project_diary_entries").delete().eq("project_id", p.id);
          if (purgeDiaryError) throw new Error(purgeDiaryError.message);
          const { data: safetyDevs, error: safetyError } = await sb().from("safety_round_deviations").select("photo").eq("project_id", p.id);
          if (safetyError) throw new Error(safetyError.message);
          const safetyPaths = (safetyDevs ?? []).flatMap((d) => (d.photo ? [d.photo] : []));
          if (safetyPaths.length) {
            const { error } = await sb().storage.from("safety-rounds").remove(safetyPaths);
            if (error) throw new Error(error.message);
          }
          const { error: purgeSafetyError } = await sb().from("safety_rounds").delete().eq("project_id", p.id);
          if (purgeSafetyError) throw new Error(purgeSafetyError.message);
        }

        // 5) Gallring: avslutade projekt vars spartid för personalliggaren har gått
        // raderas helt, med alla stämplingar och personuppgifter. Kvitton ligger kvar.
        const { data: purgeCandidates, error: ledgerPurgeError } = await sb().from("projects")
          .select("id, active, created_at, end_date")
          .eq("active", false)
          .lt("created_at", ledgerPurgeCreatedBefore(Date.now()))
          .order("created_at", { ascending: true })
          .limit(200);
        if (ledgerPurgeError) throw new Error(ledgerPurgeError.message);
        const ledgerPurgedIds: string[] = [];
        for (const p of purgeCandidates ?? []) {
          if (ledgerPurgedIds.length >= LEDGER_PURGE_MAX_PER_RUN) break;
          const { data: lastStamp, error: stampError } = await sb().from("check_ins")
            .select("ts").eq("project_id", p.id).order("ts", { ascending: false }).limit(1).maybeSingle();
          if (stampError) throw new Error(stampError.message);
          if (!isDueForLedgerPurge(p, lastStamp?.ts ?? null, Date.now())) continue;
          // Växlingsloggen mellan arbetsplatser saknar kaskad och skulle annars stoppa raderingen.
          const { error: switchError } = await sb().from("app_worksite_switches")
            .delete().or(`source_project.eq.${p.id},target_project.eq.${p.id}`);
          if (switchError) { console.error("expire-projects ledger purge failed", p.id, switchError.message); continue; }
          // Kontrollera på nytt att projektet fortfarande är avslutat i samma radering.
          const { data: removed, error: removeError } = await sb().from("projects")
            .delete().eq("id", p.id).eq("active", false).select("id");
          if (removeError) { console.error("expire-projects ledger purge failed", p.id, removeError.message); continue; }
          if (removed?.length) ledgerPurgedIds.push(p.id);
        }
        if (ledgerPurgedIds.length) console.log("expire-projects ledger purge", ledgerPurgedIds);

        return new Response(
          JSON.stringify({
            scheduledCancel: toCancel.length,
            frozen: frozen.length,
            frozenIds: frozen,
            cancelResults,
            deactivated: deactivated.length,
            deactivatedIds: deactivated,
            retentionStarted,
            documentsPurged,
            ledgerPurged: ledgerPurgedIds.length,
          }),
          { headers: { "Content-Type": "application/json" } },
        );

      },
    },
  },
});
