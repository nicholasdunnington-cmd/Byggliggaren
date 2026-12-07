import { randomAppLoginToken, sha256Base64Url } from "./app-browser-login";

/** Engångskoden gäller kort: den ska bara hinna gå från telefonens webbläsare till appen. */
export const APP_LOGIN_CODE_TTL_MS = 2 * 60_000;

/** Skapar en engångskod för den inloggade personen, bunden till appens hemlighet (bara dess kontrollsumma lagras). */
export async function createAppLoginHandoff(userId: string, challenge: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const code = randomAppLoginToken();
  const now = Date.now();
  await supabaseAdmin.from("app_login_handoffs").delete().lt("expires_at", new Date(now - 60 * 60_000).toISOString());
  const { error } = await supabaseAdmin.from("app_login_handoffs").insert({
    code_hash: await sha256Base64Url(code),
    challenge,
    user_id: userId,
    expires_at: new Date(now + APP_LOGIN_CODE_TTL_MS).toISOString(),
  });
  if (error) throw new Error("Inloggningen kunde inte lämnas över till appen.");
  return code;
}

/** Löser in koden en enda gång och ger appen en egen engångsnyckel för att logga in samma person. */
export async function redeemAppLoginHandoff(code: string, verifier: string): Promise<{ tokenHash: string } | { error: string }> {
  const failed = { error: "Inloggningen kunde inte slutföras. Försök igen." };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const nowIso = new Date().toISOString();
  const { data: row, error } = await supabaseAdmin.from("app_login_handoffs")
    .update({ used_at: nowIso })
    .eq("code_hash", await sha256Base64Url(code))
    .eq("challenge", await sha256Base64Url(verifier))
    .is("used_at", null)
    .gt("expires_at", nowIso)
    .select("user_id")
    .maybeSingle();
  if (error || !row) return failed;
  const { data: account, error: accountError } = await supabaseAdmin.auth.admin.getUserById(row.user_id);
  const email = account?.user?.email;
  if (accountError || !email) return failed;
  const { data: link, error: linkError } = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email });
  const tokenHash = link?.properties?.hashed_token;
  if (linkError || !tokenHash) return failed;
  return { tokenHash };
}
