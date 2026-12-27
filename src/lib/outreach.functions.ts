import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { LEAD_SOURCES, toLeadItem } from "./lead-followups";
import {
  OUTREACH_GROUPS, OUTREACH_SOURCE_KEYS, SENDER_KEYS, SENDER_LABELS, applyFirstMailFilter, clampDailyMax, fillDays, firstMailSkipReason, groupDailyMax, interleave, isIsoDate, isOutreachSource,
  outreachGroupOf, pendingByDateFor, planDays, sendWindow, senderKeyFor, type OutreachSource, type SenderKey,
} from "./outreach-schedule";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !data) throw new Error("Forbidden");
}
const senderKey = (v: unknown): SenderKey => (SENDER_KEYS.find((k) => k === v) ?? "byggliggaren");

/** Vilka avsändarkonton som är inlagda (adressen visas, lösenordet lämnar aldrig servern). */
export const getOutreachSenders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { senderConfig } = await import("./outreach.server");
    const one = (k: SenderKey) => senderConfig(k)?.user ?? null;
    return { byggliggaren: one("byggliggaren"), restaurangboken: one("restaurangboken"), entreprenadkoll: one("entreprenadkoll") };
  });

export const sendOutreachTestMail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { sender?: string }) => ({ sender: senderKey(d?.sender) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { sendOutreachTest } = await import("./outreach.server");
    return sendOutreachTest(data.sender);
  });

/** Läser alla rader i omgångar: en enskild fråga ger högst 1 000 rader. */
async function fetchAll(build: (from: number, to: number) => PromiseLike<{ data: any[] | null; error: { message: string } | null }>, cap: number) {
  const out: any[] = [];
  for (let from = 0; from < cap; from += 1000) {
    const { data, error } = await build(from, Math.min(from + 1000, cap) - 1);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  return out;
}

/** Lägger valda listors nya leads i kön, jämnt utspridda över 07–16. Det som inte ryms inom dagstaket går vidare till kommande vardagar. */
export const planOutreach = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { sources?: unknown; date?: unknown; max?: unknown }) => {
    const sources = (Array.isArray(d?.sources) ? d.sources : []).filter(isOutreachSource).filter((s, i, a) => a.indexOf(s) === i);
    if (!sources.length) throw new Error("Välj minst en lista");
    if (!isIsoDate(d?.date)) throw new Error("Ogiltigt datum");
    return { sources, date: d.date, max: clampDailyMax(d?.max) };
  })
  .handler(async ({ data, context }) => {
    const supabase = context.supabase as any;
    await assertAdmin(supabase, context.userId);
    const window = sendWindow(data.date);
    if (!window) return { ok: false as const, error: "Dagen har redan passerat 16:00 eller ligger för långt fram. Välj en annan dag." };

    const { senderConfig } = await import("./outreach.server");
    const missing = [...new Set(data.sources.map(senderKeyFor))].filter((k) => !senderConfig(k));
    if (missing.length) return { ok: false as const, error: `Inget e-postkonto är inlagt för ${missing.map((k) => SENDER_LABELS[k]).join(" och ")}.` };

    const pending = await fetchAll((from, to) => supabase.from("outreach_queue").select("source,lead_id,to_email,send_date")
      .eq("mail_type", "forsta").in("status", ["planerad", "skickar"]).order("id", { ascending: true }).range(from, to), 20000);
    const takenLeads = new Set(pending.map((r: any) => `${r.source}:${r.lead_id}`));
    const takenEmails = new Set(pending.map((r: any) => String(r.to_email).toLowerCase()));
    type Planned = { source: OutreachSource; lead_id: string; lead_name: string; to_email: string };
    const placed: { item: Planned; date: string; at: Date }[] = [];
    let anyRoom = false;
    // Entreprenadkolls lista planeras för sig: eget konto, egen kvot och bara vardagar.
    for (const group of OUTREACH_GROUPS) {
    const sources = data.sources.filter((s) => outreachGroupOf(s) === group);
    if (!sources.length) continue;
    const ek = group === "entreprenadkoll";
    const days = planDays(data.date, groupDailyMax(group, data.max), pendingByDateFor(pending, group), new Date(), ek);
    const room = days.reduce((n, d) => n + d.room, 0);
    if (room <= 0) continue;
    anyRoom = true;

    const perList: Planned[][] = [];
    for (const source of sources) {
      const def = LEAD_SOURCES[source];
      // En kedja har ofta samma adress på flera ställen: adressen får bara ett första mejl från listorna som delar tabell.
      const siblings = OUTREACH_SOURCE_KEYS.filter((k) => LEAD_SOURCES[k].table === def.table);
      if (siblings.length > 1) {
        const sent = await fetchAll((from, to) => supabase.from("outreach_queue").select("to_email")
          .eq("mail_type", "forsta").eq("status", "skickad").in("source", siblings).order("id", { ascending: true }).range(from, to), 100000);
        for (const r of sent) takenEmails.add(String(r.to_email).toLowerCase());
      }
      const select = `${def.select},dismissed_at${"stage" in def ? ",stage" : ""}`;
      // Hämtar lite extra så att leads som redan ligger i kön inte äter upp utrymmet.
      const rows = await fetchAll((from, to) => applyFirstMailFilter(supabase.from(def.table).select(select), source)
        .order(def.idCol, { ascending: true }).range(from, to), room + takenLeads.size);
      const list: (typeof perList)[number] = [];
      for (const raw of rows) {
        if (firstMailSkipReason(source, raw)) continue;
        const item = toLeadItem(source, raw);
        const email = String(raw.email).trim();
        if (takenLeads.has(`${source}:${item.id}`) || takenEmails.has(email.toLowerCase())) continue;
        takenEmails.add(email.toLowerCase());
        list.push({ source, lead_id: item.id, lead_name: (item.company || item.name).slice(0, 200), to_email: email });
      }
      perList.push(list);
    }

    // Blanda hantverkarna innan A/B-tilldelningen så listordning inte avgör varianten.
    if (ek) for (const list of perList) {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const a = list[i]; const b = list[j];
        if (a && b) { list[i] = b; list[j] = a; }
      }
    }
    placed.push(...fillDays(interleave(perList, room), days));
    }
    if (!anyRoom) return { ok: false as const, error: "Dagstaket är redan planerat för alla dagar som går att välja." };
    if (!placed.length) return { ok: true as const, planned: 0, days: [] as { date: string; count: number }[] };
    const rows = placed.map((p) => ({ ...p.item, send_date: p.date, scheduled_at: p.at.toISOString() }));
    // Sex veckors planering kan bli tusentals rader; de sparas i omgångar.
    let planned = 0;
    for (let i = 0; i < rows.length; i += 2000) {
      const { data: n, error } = await supabase.rpc("plan_outreach_rows", { _rows: rows.slice(i, i + 2000) });
      if (error) throw new Error(error.message);
      planned += Number(n) || 0;
    }
    const perDay = new Map<string, number>();
    for (const p of placed) perDay.set(p.date, (perDay.get(p.date) ?? 0) + 1);
    return { ok: true as const, planned, days: [...perDay].map(([date, count]) => ({ date, count })) };
  });

/** Läser nya svar i avsändarkontonas inkorgar och stryker dem som svarat nej tack eller vars mejl studsat. Körs när uppföljningen öppnas. */
export const checkOutreachReplies = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { scanAllOutreachReplies } = await import("./outreach-replies.server");
    const scans = Object.values(await scanAllOutreachReplies());
    return {
      configured: scans.length > 0,
      ok: scans.every((s) => s.ok),
      checked: scans.reduce((n, s) => n + s.checked, 0),
      declined: scans.flatMap((s) => s.declined),
      bounced: scans.flatMap((s) => s.bounced),
      error: scans.find((s) => s.error)?.error ?? null,
    };
  });
