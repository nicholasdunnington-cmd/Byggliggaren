import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { BlogPost } from "@/lib/blog-posts";

function toBlogPost(r: any): BlogPost {
  return {
    slug: r.slug,
    title: r.title,
    date: r.published_at,
    excerpt: r.excerpt,
    keywords: r.keywords ?? [],
    content: r.content ?? [],
    faq: r.faq ?? [],
  };
}

async function publicClient() {
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  });
}

export const getAutoPost = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => ({ slug: String(d?.slug ?? "").slice(0, 120) }))
  .handler(async ({ data }) => {
    const sb = await publicClient();
    const { data: row } = await sb.from("auto_blog_posts" as any).select("*").eq("slug", data.slug).eq("status", "published").maybeSingle();
    return row ? toBlogPost(row) : null;
  });

export const listAutoPosts = createServerFn({ method: "GET" }).handler(async () => {
  try {
    const sb = await publicClient();
    const { data } = await sb.from("auto_blog_posts" as any).select("*").eq("status", "published").order("published_at", { ascending: false });
    return ((data ?? []) as any[]).map(toBlogPost);
  } catch {
    return [] as BlogPost[];
  }
});

async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
  if (!data) throw new Error("Forbidden");
}

export const adminAutoBlogOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { loadAutoBlogSettings } = await import("@/lib/auto-blog.server");
    const [settings, posts, keywords] = await Promise.all([
      loadAutoBlogSettings(),
      context.supabase.from("auto_blog_posts" as any).select("slug,title,keyword,industry,status,published_at,ping_status").order("created_at", { ascending: false }).limit(100),
      context.supabase.from("auto_blog_keywords" as any).select("id,keyword,industry,source,used_at").order("created_at", { ascending: true }),
    ]);
    return { settings, posts: (posts.data ?? []) as any[], keywords: (keywords.data ?? []) as any[] };
  });

export const adminAutoBlogSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { enabled: boolean; intervalDays: number }) => ({
    enabled: !!d?.enabled,
    intervalDays: Math.min(Math.max(Number(d?.intervalDays) || 2, 1), 14),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { saveAutoBlogSettings } = await import("@/lib/auto-blog.server");
    await saveAutoBlogSettings(data);
    return { ok: true };
  });

export const adminAutoBlogPublishNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { generateAutoPost } = await import("@/lib/auto-blog.server");
    return generateAutoPost({ force: true });
  });

export const adminAutoBlogKeyword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { action: "add" | "delete"; keyword?: string; id?: string }) => ({
    action: d?.action === "delete" ? ("delete" as const) : ("add" as const),
    keyword: String(d?.keyword ?? "").trim().slice(0, 120),
    id: d?.id ? String(d.id) : undefined,
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const db = supabaseAdmin as any;
    if (data.action === "delete" && data.id) await db.from("auto_blog_keywords").delete().eq("id", data.id);
    else if (data.keyword) {
      const { error } = await db.from("auto_blog_keywords").upsert({ keyword: data.keyword, source: "manual", used_at: null }, { onConflict: "keyword" });
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const adminAutoBlogStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { slug: string; status: "published" | "hidden" }) => ({
    slug: String(d?.slug ?? ""),
    status: d?.status === "hidden" ? ("hidden" as const) : ("published" as const),
  }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await (supabaseAdmin as any).from("auto_blog_posts").update({ status: data.status }).eq("slug", data.slug);
    return { ok: true };
  });
