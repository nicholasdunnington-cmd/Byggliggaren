import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import * as rounds from "./safety-round.server";
import { workerRoundContext, workerRoundWrite } from "./safety-round-worker.server";

const token = z.string().regex(/^[A-Za-z0-9_-]{8,128}$/);
const withToken = <T extends z.ZodTypeAny>(payload: T) => z.object({ token, payload });

/** Skyddsrond för incheckad BAS-U eller skyddsombud. Varje anrop kontrollerar incheckningen på enheten igen. */
export const loadWorkerSafetyRounds = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token, page: z.number().int().min(0).default(0) }).parse(d))
  .handler(async ({ data }) => {
    const ctx = await workerRoundContext(data.token);
    if (!ctx.ok) return { denied: ctx.reason, projectName: ctx.projectName };
    const result = await rounds.loadSafetyRoundsImpl(ctx.context, { projectId: ctx.projectId, page: data.page });
    // Inställningar och tillägget hanteras av ägare och administratörer, inte härifrån.
    return { denied: null, workerName: ctx.workerName, rounds: { ...result, editor: false } };
  });

export const startWorkerSafetyRound = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => withToken(rounds.startSafetyRoundInput).parse(d))
  .handler(async ({ data }) => rounds.startSafetyRoundImpl(await workerRoundWrite(data.token, data.payload.projectId), data.payload));

export const saveWorkerSafetyRound = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => withToken(rounds.saveSafetyRoundInput).parse(d))
  .handler(async ({ data }) => rounds.saveSafetyRoundImpl(await workerRoundWrite(data.token, data.payload.projectId), data.payload));

export const saveWorkerSafetyDeviation = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => withToken(rounds.saveSafetyDeviationInput).parse(d))
  .handler(async ({ data }) => rounds.saveSafetyDeviationImpl(await workerRoundWrite(data.token, data.payload.projectId), data.payload));

export const signWorkerSafetyRound = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => withToken(rounds.signSafetyRoundInput).parse(d))
  .handler(async ({ data }) => rounds.signSafetyRoundImpl(await workerRoundWrite(data.token, data.payload.projectId), data.payload));

export const resolveWorkerSafetyDeviation = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => withToken(rounds.resolveSafetyDeviationInput).parse(d))
  .handler(async ({ data }) => rounds.resolveSafetyDeviationImpl(await workerRoundWrite(data.token, data.payload.projectId), data.payload));

export const deleteWorkerSafetyDraft = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => withToken(rounds.deleteSafetyDraftInput).parse(d))
  .handler(async ({ data }) => rounds.deleteSafetyDraftImpl(await workerRoundWrite(data.token, data.payload.projectId), data.payload));

export const loadWorkerSafetyRoundReport = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => withToken(rounds.loadSafetyRoundReportInput).parse(d))
  .handler(async ({ data }) => rounds.loadSafetyRoundReportImpl(await workerRoundWrite(data.token, data.payload.projectId), data.payload));
