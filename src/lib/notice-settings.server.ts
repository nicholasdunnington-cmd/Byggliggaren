import { getRequestHeader } from "@tanstack/react-start/server";
import { normalizeNoticeSettings, type NoticeSettings, type NoticeSite } from "./notice-settings";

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

/**
 * Sajten anropet gäller. Produktionsdomänen bestämmer alltid; webbläsarens önskemål
 * (förhandsvisning med ?site=) godtas bara på localhost och förhandsvisningsadresser.
 */
export function resolveNoticeSite(clientSite: string | null | undefined): NoticeSite {
  const raw = getRequestHeader("x-forwarded-host") || getRequestHeader("host") || "";
  const host = raw.split(",")[0]!.trim().split(":")[0]!.toLowerCase();
  const isPreview = host === "localhost" || host === "127.0.0.1" || /^id-preview--.*\.lovable\.app$/.test(host);
  if (isPreview && (clientSite === "personalloggen" || clientSite === "pizza" || clientSite === "byggliggaren" || clientSite === "entreprenadkoll")) return clientSite;
  if (/entreprenadkoll\.(se|eu|info)$/.test(host)) return "entreprenadkoll";
  if (/(restaurangboken|personalloggen)\.se/.test(host)) return "personalloggen";
  if (/pizza(ria)?registret\.se/.test(host)) return "pizza";
  return "byggliggaren";
}
