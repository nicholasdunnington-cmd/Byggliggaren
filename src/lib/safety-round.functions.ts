import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import * as rounds from "./safety-round.server";

// Reglerna ligger i safety-round.server.ts och delas med ronden för incheckad BAS-U/skyddsombud.
export const loadSafetyRounds = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => rounds.loadSafetyRoundsInput.parse(d))
  .handler(async ({ data, context }) => rounds.loadSafetyRoundsImpl(context, data));
export const startSafetyRound = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => rounds.startSafetyRoundInput.parse(d))
  .handler(async ({ data, context }) => rounds.startSafetyRoundImpl(context, data));
export const saveSafetyRound = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => rounds.saveSafetyRoundInput.parse(d))
  .handler(async ({ data, context }) => rounds.saveSafetyRoundImpl(context, data));
export const saveSafetyDeviation = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => rounds.saveSafetyDeviationInput.parse(d))
  .handler(async ({ data, context }) => rounds.saveSafetyDeviationImpl(context, data));
export const signSafetyRound = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => rounds.signSafetyRoundInput.parse(d))
  .handler(async ({ data, context }) => rounds.signSafetyRoundImpl(context, data));
export const resolveSafetyDeviation = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => rounds.resolveSafetyDeviationInput.parse(d))
  .handler(async ({ data, context }) => rounds.resolveSafetyDeviationImpl(context, data));
export const deleteSafetyDraft = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => rounds.deleteSafetyDraftInput.parse(d))
  .handler(async ({ data, context }) => rounds.deleteSafetyDraftImpl(context, data));
export const saveSafetySettings = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => rounds.saveSafetySettingsInput.parse(d))
  .handler(async ({ data, context }) => rounds.saveSafetySettingsImpl(context, data));
export const loadSafetyRoundReport = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => rounds.loadSafetyRoundReportInput.parse(d))
  .handler(async ({ data, context }) => rounds.loadSafetyRoundReportImpl(context, data));
export type { SafetyDeviation, SafetyRound, SafetyRoundReport, RoundItem } from "./safety-round.server";
