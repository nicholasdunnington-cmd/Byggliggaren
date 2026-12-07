import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  controlApprovalByCode, controlApprovalForAdmin, controlProject, controlViewerLedger, controlViewerStatus,
  decideControlByCode, decideControlForAdmin, requestControlAccess, saveControlPhone,
  issueControlPin, redeemControlPin,
} from "./control-access.server";

const token = z.string().regex(/^[A-Za-z0-9_-]{8,128}$/);
const key = z.string().regex(/^[a-f0-9]{64}$/);
const requestId = z.string().uuid();
const decision = z.enum(["approve", "deny", "close"]);

/** Öppna funktioner för den som står vid skylten: de lämnar aldrig ut liggaren utan en upplåst begäran. */
export const getControlProject = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token }).parse(d))
  .handler(async ({ data }) => controlProject(data.token));

export const createControlRequest = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token, note: z.string().trim().max(120) }).parse(d))
  .handler(async ({ data }) => requestControlAccess(data.token, data.note));

export const getControlStatus = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ requestId, viewerKey: key }).parse(d))
  .handler(async ({ data }) => controlViewerStatus(data.requestId, data.viewerKey));

export const getControlLedger = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ requestId, viewerKey: key }).parse(d))
  .handler(async ({ data }) => controlViewerLedger(data.requestId, data.viewerKey));

/** Mejllänkens hemliga kod räcker för att svara; den finns bara i mejlet till ägare och administratörer. */
export const getControlApproval = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ requestId, code: key }).parse(d))
  .handler(async ({ data }) => controlApprovalByCode(data.requestId, data.code));

export const answerControlRequest = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ requestId, code: key, decision: z.enum(["approve", "deny"]) }).parse(d))
  .handler(async ({ data }) => decideControlByCode(data.requestId, data.code, data.decision));

/** Inloggad väg (sms-länken och appen): bara projektets ägare och accepterade administratörer. */
export const getControlApprovalAsAdmin = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ requestId }).parse(d))
  .handler(async ({ data, context }) => controlApprovalForAdmin(data.requestId, async (projectId) => {
    const { data: ok } = await context.supabase.rpc("is_project_attendance_admin", { _user: context.userId, _project: projectId });
    return ok === true;
  }));

export const answerControlRequestAsAdmin = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ requestId, decision }).parse(d))
  .handler(async ({ data, context }) => decideControlForAdmin(data.requestId, data.decision, context.userId, async (projectId) => {
    const { data: ok } = await context.supabase.rpc("is_project_attendance_admin", { _user: context.userId, _project: projectId });
    return ok === true;
  }));

export const setControlPhone = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ projectId: z.string().uuid(), phone: z.string().trim().max(30) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: ok } = await context.supabase.rpc("is_project_attendance_admin", { _user: context.userId, _project: data.projectId });
    if (ok !== true) return { ok: false as const, error: "Du har inte behörighet till projektet" };
    return saveControlPhone(data.projectId, data.phone);
  });

export const createControlPin = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ requestId }).parse(d))
  .handler(async ({ data, context }) => issueControlPin(data.requestId, context.userId, async (projectId) => {
    const { data: ok } = await context.supabase.rpc("is_project_attendance_admin", { _user: context.userId, _project: projectId });
    return ok === true;
  }));

export const unlockControlWithPin = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ requestId, viewerKey: key, pin: z.string().regex(/^\d{4}$/) }).parse(d))
  .handler(async ({ data }) => redeemControlPin(data.requestId, data.viewerKey, data.pin));
