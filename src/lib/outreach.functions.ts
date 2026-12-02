import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { LEAD_SOURCES, toLeadItem } from "./lead-followups";
import {
  SENDER_LABELS, applyFirstMailFilter, clampDailyMax, firstMailSkipReason, interleave, isIsoDate, isOutreachSource,
  sendWindow, senderKeyFor, spreadSlots, type OutreachSource, type SenderKey,
} from "./outreach-schedule";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || !data) throw new Error("Forbidden");
}
const senderKey = (v: unknown): SenderKey => (v === "restaurangboken" ? "restaurangboken" : "byggliggaren");

/** Vilka avsändarkonton som är inlagda (adressen visas, lösenordet lämnar aldrig servern). */
export const getOutreachSenders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { senderConfig } = await import("./outreach.server");
    const one = (k: SenderKey) => senderConfig(k)?.user ?? null;
    return { byggliggaren: one("byggliggaren"), restaurangboken: one("restaurangboken") };
  });

export const sendOutreachTestMail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { sender?: string }) => ({ sender: senderKey(d?.sender) }))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { sendOutreachTest } = await import("./outreach.server");
    return sendOutreachTest(data.sender);
  });

/** Lägger valda listors nya leads i kön, jämnt utspridda över 07–16 den valda dagen. */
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

    const { data: pending, error: pendingError } = await supabase.from("outreach_queue").select("source,lead_id,to_email,send_date")
      .in("status", ["planerad", "skickar"]).limit(5000);
    if (pendingError) throw new Error(pendingError.message);
    const takenLeads = new Set((pending ?? []).map((r: any) => `${r.source}:${r.lead_id}`));
    const takenEmails = new Set((pending ?? []).map((r: any) => String(r.to_email).toLowerCase()));
    const room = data.max - (pending ?? []).filter((r: any) => r.send_date === data.date).length;
    if (room <= 0) return { ok: false as const, error: `Dagens tak på ${data.max} mejl är redan planerat för den dagen.` };

    const perList: { source: OutreachSource; lead_id: string; lead_name: string; to_email: string }[][] = [];
    for (const source of data.sources) {
      const def = LEAD_SOURCES[source];
      const select = `${def.select},dismissed_at${"stage" in def ? ",stage" : ""}`;
      // Hämtar lite extra så att leads som redan ligger i kön inte äter upp utrymmet.
      const { data: rows, error } = await applyFirstMailFilter(supabase.from(def.table).select(select), source)
        .order(def.idCol, { ascending: true }).limit(room + takenLeads.size);
      if (error) throw new Error(`${def.label}: ${error.message}`);
      const list: (typeof perList)[number] = [];
      for (const raw of rows ?? []) {
        if (firstMailSkipReason(source, raw)) continue;
        const item = toLeadItem(source, raw);
        const email = String(raw.email).trim();
        if (takenLeads.has(`${source}:${item.id}`) || takenEmails.has(email.toLowerCase())) continue;
        takenEmails.add(email.toLowerCase());
        list.push({ source, lead_id: item.id, lead_name: (item.company || item.name).slice(0, 200), to_email: email });
      }
      perList.push(list);
    }

    const chosen = interleave(perList, room);
    if (!chosen.length) return { ok: true as const, planned: 0, date: data.date };
    const slots = spreadSlots(chosen.length, window.start, window.end);
    const rows = chosen.map((c, i) => ({ ...c, send_date: data.date, scheduled_at: slots[i]!.toISOString() }));
    const { data: planned, error } = await supabase.rpc("plan_outreach_rows", { _rows: rows });
    if (error) throw new Error(error.message);
    return { ok: true as const, planned: Number(planned) || 0, date: data.date };
  });
