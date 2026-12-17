import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Pizzaregistret-kunder får mejl med avsändarnamnet "Pizzaregistret", svar till
 * info@pizzaregistret.se och Pizzaregistrets logga/färg. Avsändaradressen är
 * fortfarande projektets verifierade domän (byggliggaren.com). Byggliggaren-kunder
 * påverkas aldrig: allt nedan körs bara när mottagaren bevisligen är pizzakund.
 */
export const PIZZA_REPLY_TO = "info@pizzaregistret.se";
const PIZZA_LOGO = "https://pizzaregistret.se/pizza-email-logo.png";
const SKIP_LABELS = new Set(["admin-notification"]);

export async function isPizzaRecipient(
  supabase: SupabaseClient,
  to: string,
  html: string | undefined,
  label: string | undefined,
): Promise<boolean> {
  if (label && SKIP_LABELS.has(label)) return false;
  // Auth-mejl (bekräfta konto, magisk länk) från pizzadomänen har pizzalänkar.
  if (html && /pizz(eria|a)registret\.se/i.test(html)) return true;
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
    return list.length > 0 && list.every((p) => p.site_brand === "pizza");
  } catch {
    return false;
  }
}

export function pizzaBrandEmail<T extends { from?: string; subject?: string; html?: string; text?: string }>(p: T): T & { reply_to: string } {
  const swap = (s: string) =>
    s
      .replace(/https:\/\/[^"']*email-assets\/logo\.jpeg/g, PIZZA_LOGO)
      .replace(/info@byggliggaren\.com/g, PIZZA_REPLY_TO)
      .replace(/https:\/\/(www\.)?byggliggaren\.com(?!\/api\/)/g, "https://pizzaregistret.se")
      .replace(/(?<![\w./@-])byggliggaren\.com/g, "pizzaregistret.se")
      .replace(/Byggliggaren/g, "Pizzaregistret")
      .replace(/precis som personalliggaren ska vara\./g, "precis som det ska vara.")
      .replace(/byggprojekt/g, "verksamheter")
      .replace(/#1a3a6b/gi, "#1f4a36")
      .replace(/#14305a/gi, "#173a2a");
  // Lugnare, stilren pizzadesign: loggan bär namnet, ingen färgplatta i rubriken,
  // ingen orange accentlinje, diskretare knapp och rubrik.
  const restyle = (h: string) =>
    swap(h)
      .replace(/<span style="display:inline-block;width:40px;height:4px;background-color:#f59332[^"]*"><\/span>/g, "")
      .replace(/<span style="background-color:#1f4a36;color:#ffffff;padding:2px 10px;border-radius:6px;display:inline-block">([^<]*)<\/span>/g, "$1")
      .replace(/<td style="vertical-align:middle"><span style="font-size:20px;font-weight:800;color:#1f4a36[^"]*">Pizzaregistret<\/span><\/td>/g, "")
      .replace(/height:40px;width:auto/g, "height:72px;width:72px")
      .replace(/font-size:26px;font-weight:800;color:#0f172a;letter-spacing:-0.02em/g, "font-size:22px;font-weight:600;color:#1f2a24;letter-spacing:0")
      .replace(/font-weight:700;border-radius:999px;padding:14px 28px;letter-spacing:0.01em/g, "font-weight:600;border-radius:6px;padding:12px 24px;letter-spacing:0")
      .replace(/-apple-system, BlinkMacSystemFont, &#x27;Segoe UI&#x27;, Roboto, Inter, Helvetica, Arial, sans-serif/g, "Helvetica, Arial, sans-serif")
      .replace(/Den smidiga personalliggaren – i webbläsare eller app\.?/g, "Personalliggaren för pizzerior")
      .replace(/App ingår kostnadsfritt i priset · fungerar direkt i webbläsaren\./g, "Valverick AB · Stockholm")
      // Byggliggarens nyare gemensamma mall (ram, logga 200 px, orange linje, marinblå knapp) får här
      // samma lugna utseende som ovan: egen loggstorlek, ingen orange linje och varumärkets egna färger.
      .replace(/border-bottom:3px solid #f59332;/g, "")
      .replace(/(<img alt="[^"]*") height="77"( src="[^"]*" style="[^"]*?)width:200px;height:77px;max-width:100%(") width="200"/g, '$1 height="72"$2width:72px;height:72px$3 width="72"')
      .replace(/font-size:24px;font-weight:700;color:#0f172a;line-height:32px/g, "font-size:22px;font-weight:600;color:#1f2a24;line-height:30px")
      .replace(/background-color:#0f172a;color:#ffffff;font-size:16px;font-weight:600;border-radius:8px/g, "background-color:#1f4a36;color:#ffffff;font-size:16px;font-weight:600;border-radius:6px")
      .replace(/color:#0f172a;text-decoration-line:none;text-decoration:underline/g, "color:#1f4a36;text-decoration-line:none;text-decoration:underline")
      .replace(/-apple-system, BlinkMacSystemFont, &#x27;Segoe UI&#x27;, Helvetica, Arial, sans-serif/g, "Helvetica, Arial, sans-serif");
  const fromAddr = p.from?.match(/<([^>]+)>/)?.[1] ?? p.from ?? "";
  return {
    ...p,
    from: fromAddr ? `Pizzaregistret <${fromAddr}>` : p.from,
    subject: p.subject ? swap(p.subject) : p.subject,
    html: p.html ? restyle(p.html) : p.html,
    text: p.text ? swap(p.text) : p.text,
    reply_to: PIZZA_REPLY_TO,
  };
}
