import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { sameWorkerIdentity } from "./app-worksite";
import { haversineMeters } from "./location.types";
import { withinLocationRadius } from "./location-check";

const input = z.object({ sourceToken: z.string().regex(/^[A-Za-z0-9_-]{8,128}$/), token: z.string().regex(/^[A-Za-z0-9_-]{8,128}$/), employeeId: z.string().uuid() });

async function resolveSource(data: z.infer<typeof input>) {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { workerSessionStamp } = await import("./worker-access.server");
  const { data: source } = await db.from("projects").select("id,name,active,site_brand").eq("qr_token", data.sourceToken).maybeSingle();
  const { data: target } = await db.from("projects").select("*").eq("qr_token", data.token).maybeSingle();
  if (!source || !target || source.id === target.id || source.site_brand !== "byggliggaren" || target.site_brand !== "byggliggaren" || !source.active || !target.active) return null;
  const stamp = await workerSessionStamp(source.id);
  if (!stamp.employeeId || !stamp.checkInId) return null;
  const { data: from } = await db.from("employees").select("personal_number,companies!inner(project_id)").eq("id", stamp.employeeId).eq("companies.project_id", source.id).maybeSingle();
  const { data: to } = await db.from("employees").select("personal_number,companies!inner(project_id)").eq("id", data.employeeId).eq("companies.project_id", target.id).maybeSingle();
  if (!from || !to || !sameWorkerIdentity(from.personal_number, to.personal_number)) return null;
  return { db, source, target, employeeId: stamp.employeeId, sourceIn: stamp.checkInId };
}

export const getAppWorksiteOffer = createServerFn({ method: "POST" })
  .inputValidator((v: unknown) => input.parse(v))
  .handler(async ({ data }) => {
    const ctx = await resolveSource(data);
    if (!ctx) return null;
    const { checkedInWorker } = await import("./worker-access.server");
    if (!(await checkedInWorker(ctx.source.id, ctx.employeeId))) return null;
    return { sourceName: ctx.source.name, targetName: ctx.target.name };
  });

export const switchAppWorksite = createServerFn({ method: "POST" })
  .inputValidator((v: unknown) => input.extend({ operationId: z.string().uuid(), lat: z.number().min(-90).max(90).optional(), lng: z.number().min(-180).max(180).optional(), accuracy: z.number().nonnegative().optional() }).parse(v))
  .handler(async ({ data }) => {
    const ctx = await resolveSource(data);
    if (!ctx) throw new Error("Bytet kunde inte verifieras. Checka ut från den tidigare arbetsplatsen först.");
    const { target, db } = ctx;
    if (target.enforce_location === true && target.address_lat !== null && target.address_lng !== null) {
      if (data.lat === undefined || data.lng === undefined) throw new Error("Tillåt platsåtkomst före byte av arbetsplats.");
      if (!withinLocationRadius(haversineMeters(data.lat, data.lng, target.address_lat, target.address_lng), target.location_radius_meters ?? 500, data.accuracy)) throw new Error("Du är för långt från den nya arbetsplatsen.");
    }
    const { resolvePlan } = await import("./safety-plan.server");
    const { plan } = await resolvePlan(data.token, data.employeeId);
    if (plan) {
      const { data: accepted } = await db.from("safety_plan_acceptances").select("id").eq("project_id", target.id).eq("employee_id", data.employeeId).eq("document_version", plan.storage_path).maybeSingle();
      if (!accepted) throw new Error("Läs och godkänn arbetsmiljöplanen före bytet.");
    }
    const { data: result, error } = await db.rpc("app_switch_worksite", { _id: data.operationId, _source_project: ctx.source.id, _target_project: target.id, _source_employee: ctx.employeeId, _target_employee: data.employeeId, _source_in: ctx.sourceIn, ...(data.lat !== undefined ? { _lat: data.lat } : {}), ...(data.lng !== undefined ? { _lng: data.lng } : {}), ...(data.accuracy !== undefined ? { _accuracy: data.accuracy } : {}) });
    if (error) throw new Error(error.message);
    if (!result || typeof result !== "object" || Array.isArray(result) || typeof result['inId'] !== "string") throw new Error("Bytet kunde inte bekräftas.");
    const { setCheckedInSession } = await import("./worker-access.server");
    await setCheckedInSession(target.id, data.employeeId, result['inId'], "in");
    // Retain the old encrypted receipt for idempotent retry after a lost response.
    // The old session has no active access because its latest stamp is now Out.
    return { ok: true as const };
  });