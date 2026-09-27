import { normalizeNoticeSettings, type NoticeSettings } from "./notice-settings";

export async function loadNoticeSettings(): Promise<NoticeSettings> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await (supabaseAdmin as any)
      .from("admin_settings")
      .select("value")
      .eq("key", "notice_settings")
      .maybeSingle();
    return normalizeNoticeSettings(data?.value);
  } catch {
    return normalizeNoticeSettings(null);
  }
}
