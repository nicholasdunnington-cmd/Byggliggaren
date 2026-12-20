import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ekAccess } from "@/lib/ek-billing";
import { voiceUsesLeft } from "@/lib/ek-jobs";

export type EkVoiceResult =
  | { status: "ok"; text: string; left: number }
  | { status: "limit" | "locked" | "empty" | "error"; text: ""; left: number };

/**
 * Turns a short recording into a job description for the signed-in craftsman to review. Capped per job and per
 * day so the shared AI cost stays bounded; neither sound nor text is stored.
 */
export const ekDescribeBySpeech = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ ref: z.string().uuid(), mime: z.string().max(80), audio: z.string().min(1400).max(3_000_000).regex(/^[A-Za-z0-9+/]+=*$/) }))
  .handler(async ({ data, context }): Promise<EkVoiceResult> => {
    const sb = context.supabase;
    const none = (status: "limit" | "locked" | "empty" | "error", left = 0): EkVoiceResult => ({ status, text: "", left });
    const { audioType, transcribeJobDescription } = await import("@/lib/ek-voice.server");
    const mime = audioType(data.mime);
    if (!mime) return none("error");
    const { data: account } = await sb.rpc("ek_ensure_account");
    if (!account || ekAccess(account, Date.now()).state === "ended") return none("locked");
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const [onJob, today] = await Promise.all([
      sb.from("ek_voice_uses").select("id", { count: "exact", head: true }).eq("ref", data.ref),
      sb.from("ek_voice_uses").select("id", { count: "exact", head: true }).gte("created_at", since),
    ]);
    if (onJob.error || today.error) return none("error");
    const left = voiceUsesLeft(onJob.count ?? 0, today.count ?? 0);
    if (left <= 0) return none("limit");
    // Räknas innan AI-anropet, så att taket håller även om flera inläsningar skickas samtidigt.
    const { error: logError } = await sb.from("ek_voice_uses").insert({ ref: data.ref });
    if (logError) return none("error", left);
    try {
      const bytes = Uint8Array.from(atob(data.audio), char => char.charCodeAt(0));
      const text = await transcribeJobDescription(bytes, mime);
      return text ? { status: "ok", text: text.slice(0, 4000), left: left - 1 } : none("empty", left - 1);
    } catch (error) {
      console.error("ek voice failed", error);
      return none("error", left - 1);
    }
  });
