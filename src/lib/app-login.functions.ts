import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { APP_LOGIN_TOKEN } from "./app-browser-login";
import { createAppLoginHandoff, redeemAppLoginHandoff } from "./app-login.server";

const token = z.string().regex(APP_LOGIN_TOKEN);

/** Anropas av inloggningssidan i telefonens webbläsare när personen har loggat in. */
export const createAppLoginCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ challenge: token }).parse(d))
  .handler(async ({ data, context }) => ({ code: await createAppLoginHandoff(context.userId, data.challenge) }));

/** Anropas av appen. Öppen utan inloggning, men kräver både engångskoden och appens hemlighet. */
export const redeemAppLogin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ code: token, verifier: token }).parse(d))
  .handler(async ({ data }) => redeemAppLoginHandoff(data.code, data.verifier));
