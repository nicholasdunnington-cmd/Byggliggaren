import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { loadWorkerSelfcheck, signWorkerSelfcheck } from "./selfcheck.server";

const token = z.string().regex(/^[A-Za-z0-9_-]{8,128}$/);
const entry = z.object({
  pointId: z.string().uuid(),
  value: z.number().min(-60).max(300).nullable(),
  ok: z.boolean(),
  action: z.string().trim().max(500).nullable(),
  note: z.string().trim().max(500).nullable(),
});

/** Personalens egenkontroll: kräver incheckning på enheten, samma regel som telefonboken. */
export const getWorkerSelfcheck = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token }).parse(d))
  .handler(async ({ data }) => loadWorkerSelfcheck(data.token));

export const signSelfcheckAsWorker = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token, entries: z.array(entry).min(1).max(60) }).parse(d))
  .handler(async ({ data }) => signWorkerSelfcheck(data.token, data.entries));
