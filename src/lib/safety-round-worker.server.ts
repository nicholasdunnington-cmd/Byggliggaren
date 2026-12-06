import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { splitRole } from "./safety-roles";
import type { RoundContext } from "./safety-round.server";

export type WorkerRoundDenied = "not_found" | "not_checked_in" | "not_role";

/**
 * Skyddsrond utan konto: bara den som är incheckad på just den här enheten och har rollen
 * BAS-U eller Skyddsombud i projektet. Ronden sparas i projektägarens namn som utkast,
 * men godkännandet bär personens eget namn och id.
 */
export async function workerRoundContext(token: string): Promise<
  | { ok: true; context: RoundContext; projectId: string; projectName: string; workerName: string }
  | { ok: false; reason: WorkerRoundDenied; projectName: string }
> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: project, error } = await supabaseAdmin.from("projects")
    .select("id, name, active, site_brand, owner_id").eq("qr_token", token).maybeSingle();
  if (error) throw new Error("Skyddsronden kunde inte öppnas");
  if (!project || project.site_brand !== "byggliggaren" || !project.active || !project.owner_id) return { ok: false, reason: "not_found", projectName: project?.name ?? "" };
  const { checkedInWorkerId } = await import("./worker-access.server");
  const employeeId = await checkedInWorkerId(project.id);
  if (!employeeId) return { ok: false, reason: "not_checked_in", projectName: project.name };
  const { data: employee } = await supabaseAdmin.from("employees").select("name, role").eq("id", employeeId).maybeSingle();
  const tags = splitRole(employee?.role).tags;
  if (!employee || !(tags.includes("BAS-U") || tags.includes("Skyddsombud"))) return { ok: false, reason: "not_role", projectName: project.name };
  const name = employee.name.trim() || "BAS-U";
  return {
    ok: true, projectId: project.id, projectName: project.name, workerName: name,
    context: { supabase: supabaseAdmin as unknown as SupabaseClient<Database>, userId: project.owner_id, claims: {}, worker: { employeeId, name } },
  };
}

/** Kontrollerar åtkomsten och att anropet gäller samma projekt som QR-koden. */
export async function workerRoundWrite(token: string, projectId: string) {
  const ctx = await workerRoundContext(token);
  if (!ctx.ok) throw new Error(ctx.reason === "not_checked_in" ? "Checka in på den här mobilen för att gå skyddsronden" : "Skyddsronden är inte tillgänglig");
  if (ctx.projectId !== projectId) throw new Error("Skyddsronden hör till ett annat projekt");
  return ctx.context;
}
