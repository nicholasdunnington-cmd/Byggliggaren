import { BLOG_POSTS, type BlogPost } from "@/lib/blog-posts";

const ORIGIN = "https://byggliggaren.com";
const INDEXNOW_KEY = "60ad7c0dc6764558b86ef943f7879b12";
const AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const SETTINGS_KEY = "auto_blog";

export type AutoBlogSettings = { enabled: boolean; intervalDays: number };
const DEFAULTS: AutoBlogSettings = { enabled: true, intervalDays: 2 };

const INDUSTRY_PAGES: Record<string, string> = {
  bygg: "/personalliggare-bygg",
  restaurang: "/personalliggare-for/restaurang",
  frisor: "/personalliggare-for/frisor",
  fordonsservice: "/personalliggare-for/fordonsservice",
  tvatteri: "/personalliggare-for/tvatteri",
  livsmedelsgrossist: "/personalliggare-for/livsmedelsgrossist",
};

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

export async function loadAutoBlogSettings(): Promise<AutoBlogSettings> {
  const db = await admin();
  const { data } = await db.from("admin_settings").select("value").eq("key", SETTINGS_KEY).maybeSingle();
  const v = (data?.value ?? {}) as Partial<AutoBlogSettings>;
  return {
    enabled: typeof v.enabled === "boolean" ? v.enabled : DEFAULTS.enabled,
    intervalDays: Math.min(Math.max(Number(v.intervalDays) || DEFAULTS.intervalDays, 1), 14),
  };
}

export async function saveAutoBlogSettings(s: AutoBlogSettings) {
  const db = await admin();
  await db.from("admin_settings").upsert({ key: SETTINGS_KEY, value: s }, { onConflict: "key" });
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/å|ä/g, "a")
    .replace(/ö/g, "o")
    .replace(/é/g, "e")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 70);
}

function guessIndustry(k: string): string {
  const s = k.toLowerCase();
  if (/restaurang|pizz|café|cafe|krog|bar/.test(s)) return "restaurang";
  if (/fris|skönhet|nagel|salong/.test(s)) return "frisor";
  if (/verkstad|däck|bil|fordon|lack/.test(s)) return "fordonsservice";
  if (/tvätteri|tvatteri/.test(s)) return "tvatteri";
  if (/grossist|tobak|livsmedel/.test(s)) return "livsmedelsgrossist";
  return "bygg";
}

async function gscCandidates(): Promise<string[]> {
  const apiKey = process.env.GOOGLE_SEARCH_CONSOLE_API_KEY;
  const lovableKey = process.env.LOVABLE_API_KEY;
  if (!apiKey || !lovableKey) return [];
  try {
    const end = new Date();
    const start = new Date(Date.now() - 28 * 86400_000);
    const res = await fetch(
      `https://connector-gateway.lovable.dev/google_search_console/webmasters/v3/sites/${encodeURIComponent(ORIGIN + "/")}/searchAnalytics/query`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate: start.toISOString().slice(0, 10),
          endDate: end.toISOString().slice(0, 10),
          dimensions: ["query"],
          rowLimit: 200,
        }),
      },
    );
    if (!res.ok) return [];
    const json = await res.json();
    return ((json.rows ?? []) as any[])
      .filter((r) => r.position > 8 && r.impressions >= 5 && /personalliggare|liggare|id06|skatteverket/i.test(r.keys[0]))
      .sort((a, b) => b.impressions - a.impressions)
      .map((r) => r.keys[0] as string);
  } catch {
    return [];
  }
}

async function existingTitles(db: any): Promise<{ titles: string[]; keywords: Set<string> }> {
  const { data } = await db.from("auto_blog_posts").select("title, keyword");
  const titles = [...BLOG_POSTS.map((p) => p.title), ...((data ?? []) as any[]).map((r) => r.title)];
  const keywords = new Set<string>([
    ...BLOG_POSTS.flatMap((p) => (p.keywords ?? []).map((k) => k.toLowerCase())),
    ...((data ?? []) as any[]).map((r) => String(r.keyword).toLowerCase()),
  ]);
  return { titles, keywords };
}

async function pickKeyword(db: any): Promise<{ keyword: string; industry: string; id?: string }> {
  const { keywords } = await existingTitles(db);
  // 1. Manuella sökord först, sedan startlistan
  const { data: list } = await db
    .from("auto_blog_keywords")
    .select("id, keyword, industry, source")
    .is("used_at", null)
    .order("source", { ascending: true }) // "manual" < "seed"
    .order("created_at", { ascending: true });
  const manual = ((list ?? []) as any[]).filter((r) => r.source === "manual");
  if (manual[0]) return { keyword: manual[0].keyword, industry: manual[0].industry ?? guessIndustry(manual[0].keyword), id: manual[0].id };
  // 2. Search Console: sökord där vi syns men inte ligger högt
  for (const k of await gscCandidates()) {
    if (!keywords.has(k.toLowerCase())) return { keyword: k, industry: guessIndustry(k) };
  }
  // 3. Startlista – rotera bransch efter senaste inlägget
  const { data: last } = await db.from("auto_blog_posts").select("industry").order("created_at", { ascending: false }).limit(1);
  const lastIndustry = last?.[0]?.industry;
  const seeds = ((list ?? []) as any[]).filter((r) => !keywords.has(String(r.keyword).toLowerCase()));
  const pick = seeds.find((r) => r.industry !== lastIndustry) ?? seeds[0];
  if (pick) return { keyword: pick.keyword, industry: pick.industry ?? guessIndustry(pick.keyword), id: pick.id };
  throw new Error("Inga oanvända sökord kvar – lägg till fler i listan.");
}

const TOOL = {
  type: "function",
  function: {
    name: "write_post",
    description: "Returnera det färdiga blogginlägget.",
    parameters: {
      type: "object",
      additionalProperties: false,
      properties: {
        title: { type: "string", description: "Max 60 tecken, innehåller sökordet." },
        excerpt: { type: "string", description: "Metabeskrivning, 130–160 tecken." },
        keywords: { type: "array", items: { type: "string" } },
        content: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: { type: { type: "string", enum: ["p", "h2"] }, text: { type: "string" } },
            required: ["type", "text"],
          },
        },
        faq: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: { q: { type: "string" }, a: { type: "string" } },
            required: ["q", "a"],
          },
        },
      },
      required: ["title", "excerpt", "keywords", "content", "faq"],
    },
  },
};

function styleSample(): string {
  const s = BLOG_POSTS.slice(0, 2)
    .map((p) => `RUBRIK: ${p.title}\n${p.content.slice(0, 5).map((b) => (b.type === "h2" ? `## ${b.text}` : b.text)).join("\n")}`)
    .join("\n\n---\n\n");
  return s.slice(0, 5000);
}

async function writePost(keyword: string, industry: string, titles: string[]) {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("AI-nyckel saknas");
  const industryPage = INDUSTRY_PAGES[industry] ?? "/personalliggare";
  const system = [
    "Du skriver blogginlägg på svenska för Byggliggaren (byggliggaren.com), en elektronisk personalliggare med QR-incheckning i mobilen.",
    "Använd exakt samma tonläge som exempeltexterna: sakligt, konkret, kortfattat, direkt tilltal (du), praktiska steg och siffror.",
    "FAKTA du får använda: 299 kr/mån per aktivt projekt, ingen bindningstid, inga kort eller kortläsare, incheckning via QR-kod i egen mobil eller på gemensam dator/surfplatta, över 20 språk, export till Skatteverket vid kontroll, Fortnox- och Bokio-koppling, igång på några minuter, rabattkod TESTA20 ger 20 % första månaden.",
    "Skatteverkets kontrollavgift: 12 500 kr per tillfälle plus 2 500 kr per person som inte är registrerad (bygg: 12 500 kr + 2 500 kr per person). Hitta inte på andra belopp, lagparagrafer eller statistik.",
    "VIKTIGT: Skriv att Byggliggaren hjälper kunder att uppfylla/möta Skatteverkets krav. Skriv ALDRIG att Byggliggaren är godkänd, certifierad, rekommenderad eller samarbetar med Skatteverket.",
    "Branscher med personalliggarkrav som vi täcker: bygg, restaurang/café/pizzeria, frisör/skönhet, fordonsservice (bilverkstad, däck, biltvätt), tvätteri, livsmedels- och tobaksgrossist.",
    `Länka inline med markdown [text](sökväg) till minst tre av: ${industryPage}, /pris, /krav, /funktion, /behover-jag-personalliggare, /digital-personalliggare. Använd bara dessa sökvägar.`,
    "Struktur: inledande stycke som direkt svarar på sökordet, sedan 5–7 h2-sektioner med 1–2 stycken var. Totalt minst 800 ord. 4–5 FAQ-frågor med konkreta svar.",
    "Ingen markdown förutom länkar. Inga emojis. Ingen fetstil.",
    `Aktuellt år är ${new Date().getFullYear()}. Nämn aldrig tidigare år som aktuella.`,
  ].join("\n");
  const user = `Sökord: "${keyword}"\nBransch: ${industry}\nUndvik att upprepa dessa befintliga rubriker: ${titles.slice(0, 80).join(" | ")}\n\nExempel på tonläge:\n${styleSample()}`;
  const res = await fetch(AI_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-pro",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      tools: [TOOL],
      tool_choice: { type: "function", function: { name: "write_post" } },
    }),
  });
  if (!res.ok) throw new Error(`AI-fel ${res.status}: ${await res.text()}`);
  const json = await res.json();
  const args = json.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
  if (!args) throw new Error("AI returnerade inget inlägg");
  const post = JSON.parse(args) as Pick<BlogPost, "title" | "excerpt" | "keywords" | "content"> & { faq: { q: string; a: string }[] };
  const bad = /godkänd av skatteverket|certifierad av skatteverket|skatteverket (har )?godkänt|rekommenderas av skatteverket/i;
  const all = [post.title, post.excerpt, ...post.content.map((c) => c.text), ...post.faq.map((f) => f.q + f.a)].join(" ");
  if (bad.test(all)) throw new Error("Texten påstod godkännande från Skatteverket – kasserad.");
  if (post.title.length > 60) post.title = post.title.slice(0, 60).replace(/\s+\S*$/, "");
  if (post.excerpt.length > 160) post.excerpt = post.excerpt.slice(0, 157).replace(/\s+\S*$/, "") + "…";
  return post;
}

async function pingSearchEngines(url: string): Promise<string> {
  const out: string[] = [];
  try {
    const r = await fetch("https://api.indexnow.org/IndexNow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: "byggliggaren.com", key: INDEXNOW_KEY, keyLocation: `${ORIGIN}/${INDEXNOW_KEY}.txt`, urlList: [url, `${ORIGIN}/blogg`] }),
    });
    out.push(`IndexNow ${r.status}`);
  } catch {
    out.push("IndexNow fel");
  }
  // Google: skicka in sitemapen på nytt via Search Console
  const apiKey = process.env.GOOGLE_SEARCH_CONSOLE_API_KEY;
  const lovableKey = process.env.LOVABLE_API_KEY;
  if (apiKey && lovableKey) {
    try {
      const r = await fetch(
        `https://connector-gateway.lovable.dev/google_search_console/webmasters/v3/sites/${encodeURIComponent(ORIGIN + "/")}/sitemaps/${encodeURIComponent(ORIGIN + "/sitemap.xml")}`,
        { method: "PUT", headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": apiKey } },
      );
      out.push(`Google ${r.status}`);
    } catch {
      out.push("Google fel");
    }
  } else out.push("Google ej kopplat");
  return out.join(", ");
}

export async function generateAutoPost(opts: { force?: boolean } = {}) {
  const db = await admin();
  const settings = await loadAutoBlogSettings();
  if (!opts.force) {
    if (!settings.enabled) return { skipped: "avstängd" };
    const { data: last } = await db.from("auto_blog_posts").select("created_at").order("created_at", { ascending: false }).limit(1);
    const lastAt = last?.[0]?.created_at ? new Date(last[0].created_at).getTime() : 0;
    if (Date.now() - lastAt < settings.intervalDays * 86400_000 - 3 * 3600_000) return { skipped: "för tidigt" };
  }
  const { keyword, industry, id } = await pickKeyword(db);
  const { titles } = await existingTitles(db);
  const post = await writePost(keyword, industry, titles);
  let slug = slugify(post.title) || slugify(keyword);
  const taken = BLOG_POSTS.some((p) => p.slug === slug) || (await db.from("auto_blog_posts").select("id").eq("slug", slug).maybeSingle()).data;
  if (taken) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
  const { error } = await db.from("auto_blog_posts").insert({
    slug,
    title: post.title,
    excerpt: post.excerpt,
    keyword,
    industry,
    keywords: [keyword, ...(post.keywords ?? [])].slice(0, 8),
    content: post.content,
    faq: post.faq,
    status: "published",
    published_at: today,
  });
  if (error) throw new Error(error.message);
  if (id) await db.from("auto_blog_keywords").update({ used_at: new Date().toISOString() }).eq("id", id);
  else await db.from("auto_blog_keywords").upsert({ keyword, industry, source: "gsc", used_at: new Date().toISOString() }, { onConflict: "keyword" });
  const url = `${ORIGIN}/blogg/${slug}`;
  const ping = await pingSearchEngines(url);
  await db.from("auto_blog_posts").update({ ping_status: ping }).eq("slug", slug);
  return { ok: true, slug, url, keyword, ping };
}
