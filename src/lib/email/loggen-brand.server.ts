import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * restaurangboken.se-kunder får mejl med avsändarnamnet "restaurangboken.se", svar
 * till info@restaurangboken.se och Restaurangbokens logga/färger. Avsändaradressen är
 * fortfarande projektets verifierade domän (byggliggaren.com). Byggliggaren- och
 * Pizzaregistret-kunder påverkas aldrig: allt nedan körs bara när mottagaren
 * bevisligen är personalloggen-kund.
 */
export const LOGGEN_REPLY_TO = "info@restaurangboken.se";
import { RESTAURANT_WORDMARK_URL } from "@/lib/email/restaurant-email-logo";

// Den uppladdade Restaurangboken-loggan (vit text på mörk platta), inte den gamla ikonen.
const LOGGEN_LOGO = RESTAURANT_WORDMARK_URL;
const SKIP_LABELS = new Set(["admin-notification"]);

export async function isLoggenRecipient(
  supabase: SupabaseClient,
  to: string,
  html: string | undefined,
  label: string | undefined,
): Promise<boolean> {
  if (label && SKIP_LABELS.has(label)) return false;
  // Auth-mejl (bekräfta konto, magisk länk) från restaurangboken.se har loggenlänkar.
  if (html && /restaurangboken\.se/i.test(html)) return true;
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", to.toLowerCase())
      .maybeSingle();
    if (!profile?.id) return false;
    const { data: projects } = await supabase
      .from("projects")
      .select("site_brand")
      .eq("owner_id", profile.id);
    const list = (projects ?? []) as { site_brand?: string }[];
    return list.length > 0 && list.every((p) => p.site_brand === "personalloggen");
  } catch {
    return false;
  }
}

export function loggenBrandEmail<T extends { from?: string; subject?: string; html?: string; text?: string }>(p: T): T & { reply_to: string } {
  const swap = (s: string) =>
    s
      .replace(/https:\/\/[^"']*email-assets\/logo\.jpeg/g, LOGGEN_LOGO)
      .replace(/info@byggliggaren\.com/g, LOGGEN_REPLY_TO)
      .replace(/https:\/\/(www\.)?byggliggaren\.com(?!\/api\/)/g, "https://restaurangboken.se")
      .replace(/(?<![\w./@-])byggliggaren\.com/g, "restaurangboken.se")
      .replace(/Byggliggaren/g, "restaurangboken.se")
      .replace(/precis som personalliggaren ska vara\./g, "precis som det ska vara.")
      .replace(/byggprojekt/g, "verksamheter")
      // Även i textversionen, därför här och inte bland utseendereglerna.
      .replace(/Den smidiga personalliggaren – i webbläsare eller app\.?/g, "Restaurangboken – schema, tidrapportering och personalliggare")
      .replace(/#1a3a6b/gi, "#788873")
      .replace(/#14305a/gi, "#677663");
  // Lugnare, stilren design: loggan bär namnet, ingen färgplatta i rubriken,
  // ingen orange accentlinje, diskretare knapp och rubrik.
  const restyle = (h: string) =>
    swap(h)
      .replace(/<span style="display:inline-block;width:40px;height:4px;background-color:#f59332[^"]*"><\/span>/g, "")
      .replace(/<span style="background-color:#788873;color:#ffffff;padding:2px 10px;border-radius:6px;display:inline-block">([^<]*)<\/span>/g, "$1")
      .replace(/<td style="vertical-align:middle"><span style="font-size:20px;font-weight:800;color:#788873[^"]*">restaurangboken\.se<\/span><\/td>/g, "")
      .replace(/height:40px;width:auto/g, "width:190px;height:auto;max-width:100%;background-color:#0C0D11;border-radius:6px;padding:14px 18px")
      .replace(/font-size:26px;font-weight:800;color:#0f172a;letter-spacing:-0.02em/g, "font-size:22px;font-weight:600;color:#343D31;letter-spacing:0")
      .replace(/font-weight:700;border-radius:999px;padding:14px 28px;letter-spacing:0.01em/g, "font-weight:600;border-radius:8px;padding:12px 24px;letter-spacing:0")
      .replace(/background-color:#788873;color:#ffffff;font-size:16px;font-weight:600;border-radius:8px/g, "background-color:#343D31;color:#ffffff;font-size:15px;font-weight:600;border-radius:6px")
      .replace(/-apple-system, BlinkMacSystemFont, &#x27;Segoe UI&#x27;, Roboto, Inter, Helvetica, Arial, sans-serif/g, "Helvetica, Arial, sans-serif")
      .replace(/App ingår kostnadsfritt i priset · fungerar direkt i webbläsaren\./g, "Valverick AB · org.nr 559573-1869 · Stockholm")
      // Byggliggarens nyare gemensamma mall (ram, logga 200 px, orange linje, marinblå knapp) får här
      // samma utseende som Restaurangbokens egna mall: egen loggstorlek, grön linje och varumärkets egna färger.
      .replace(/border-bottom:3px solid #f59332;/g, "border-bottom:3px solid #788873;")
      .replace(/(<img alt="[^"]*") height="77"( src="[^"]*" style="[^"]*?)width:200px;height:77px;max-width:100%(") width="200"/g, '$1$2width:190px;height:auto;max-width:100%;background-color:#0C0D11;border-radius:6px;padding:14px 18px$3')
      .replace(/font-size:24px;font-weight:700;color:#0f172a;line-height:32px/g, "font-size:22px;font-weight:600;color:#1F241D;line-height:30px")
      .replace(/background-color:#0f172a;color:#ffffff;font-size:16px;font-weight:600;border-radius:8px/g, "background-color:#343D31;color:#ffffff;font-size:16px;font-weight:600;border-radius:8px")
      .replace(/color:#0f172a;text-decoration-line:none;text-decoration:underline/g, "color:#788873;text-decoration-line:none;text-decoration:underline")
      .replace(/-apple-system, BlinkMacSystemFont, &#x27;Segoe UI&#x27;, Helvetica, Arial, sans-serif/g, "Helvetica, Arial, sans-serif")
      // Sist: återstående blågrå toner byts mot Restaurangbokens (samma värden som i _restaurant.tsx).
      .replace(/#0f172a/gi, "#1F241D")
      .replace(/#334155/gi, "#3F463C")
      .replace(/#64748b/gi, "#6F756A")
      .replace(/#94a3b8/gi, "#8A8F85")
      .replace(/#e2e8f0/gi, "#E4E2DA")
      .replace(/#f7f8fa/gi, "#F6F5F1");
  const fromAddr = p.from?.match(/<([^>]+)>/)?.[1] ?? p.from ?? "";
  return {
    ...p,
    from: fromAddr ? `restaurangboken.se <${fromAddr}>` : p.from,
    subject: p.subject ? swap(p.subject) : p.subject,
    html: p.html ? restyle(p.html) : p.html,
    text: p.text ? swap(p.text) : p.text,
    reply_to: LOGGEN_REPLY_TO,
  };
}
