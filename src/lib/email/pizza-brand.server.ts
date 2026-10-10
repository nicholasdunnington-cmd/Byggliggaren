import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Pizzaregistret-kunder får mejl med avsändarnamnet "Pizzaregistret", svar till
 * info@pizzaregistret.se och Pizzaregistrets logga/färg. Avsändaradressen är
 * fortfarande projektets verifierade domän (byggliggaren.com). Byggliggaren-kunder
 * påverkas aldrig: allt nedan körs bara när mottagaren bevisligen är pizzakund.
 */
export const PIZZA_REPLY_TO = "info@pizzaregistret.se";
const PIZZA_LOGO = "https://pizzaregistret.se/pizza-icon-192.png";
const SKIP_LABELS = new Set(["admin-notification"]);

export async function isPizzaRecipient(
  supabase: SupabaseClient,
  to: string,
  html: string | undefined,
  label: string | undefined,
): Promise<boolean> {
  if (label && SKIP_LABELS.has(label)) return false;
  // Auth-mejl (bekräfta konto, magisk länk) från pizzadomänen har pizzalänkar.
  if (html && /pizz(eria|a)registret\.se/i.test(html) && !/byggliggaren\.com\/(?!api\/public)/i.test(html.replace(/https:\/\/byggliggaren\.com\/?["']/g, ""))) {
    return true;
  }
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
      .replace(/byggprojekt/g, "verksamheter")
      .replace(/#1a3a6b/gi, "#1f4a36")
      .replace(/#14305a/gi, "#173a2a");
  const fromAddr = p.from?.match(/<([^>]+)>/)?.[1] ?? p.from ?? "";
  return {
    ...p,
    from: fromAddr ? `Pizzaregistret <${fromAddr}>` : p.from,
    subject: p.subject ? swap(p.subject) : p.subject,
    html: p.html ? swap(p.html) : p.html,
    text: p.text ? swap(p.text) : p.text,
    reply_to: PIZZA_REPLY_TO,
  };
}
