import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { LEAD_SOURCES, toLeadItem, type LeadSource } from "./lead-followups";
import {
  WARM_LOOKBACK_DAYS, isLeadMailRef, isLeadToken, isWarmVisit, mergeVisits, summarizeVisit,
  type VisitEvent, type VisitSummary, type WarmLead,
} from "./warm-leads";

type Row = Record<string, any>;
async function readAll(build: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: { message: string } | null }>, cap: number) {
  const out: Row[] = [];
  for (let from = 0; from < cap; from += 1000) {
    const { data, error } = await build(from, Math.min(from + 1000, cap) - 1);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  return out;
}
const chunks = <T,>(list: T[], size: number) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));
const TOKEN_SOURCES = (Object.keys(LEAD_SOURCES) as LeadSource[]).filter((k) => LEAD_SOURCES[k].select.includes("invite_token"));

/** Mottagare av utskick som besökt sajten via mejlets länk, varit aktiva minst en minut och klickat runt – med telefonnummer. */
export const getWarmLeads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ leads: WarmLead[]; visitors: number }> => {
    const db = context.supabase as any;
    const { data: isAdmin, error: roleError } = await db.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError || !isAdmin) throw new Error("Forbidden");

    const since = new Date(Date.now() - WARM_LOOKBACK_DAYS * 86_400_000).toISOString();
    const refs = await readAll((from, to) => db.from("page_events").select("visitor_id,meta,ts")
      .eq("event_name", "lead_visit").gte("ts", since).order("ts").order("id").range(from, to), 10_000);

    // Första besöket per besökare och länk avgör varifrån tiden räknas.
    const byVisitor = new Map<string, { refs: Map<string, "m" | "t">; since: string }>();
    for (const r of refs) {
      const meta = (r["meta"] ?? {}) as { m?: unknown; t?: unknown };
      const kind = isLeadMailRef(meta.m) ? "m" : isLeadToken(meta.t) ? "t" : null;
      if (!kind || !r["visitor_id"] || r["visitor_id"] === "anon") continue;
      const value = String(kind === "m" ? meta.m : meta.t).toLowerCase();
      const entry = byVisitor.get(r["visitor_id"]) ?? { refs: new Map(), since: r["ts"] as string };
      entry.refs.set(value, kind);
      byVisitor.set(r["visitor_id"], entry);
    }
    if (!byVisitor.size) return { leads: [], visitors: 0 };

    const events = new Map<string, VisitEvent[]>();
    for (const ids of chunks([...byVisitor.keys()], 40)) {
      const rows = await readAll((from, to) => db.from("page_events").select("visitor_id,event_name,path,ts,meta")
        .in("visitor_id", ids).in("event_name", ["page_time", "click"]).gte("ts", since).order("ts").order("id").range(from, to), 20_000);
      for (const r of rows) {
        const list = events.get(r["visitor_id"]) ?? [];
        list.push(r as VisitEvent);
        events.set(r["visitor_id"], list);
      }
    }

    // Samma lead kan ha öppnat länken på flera enheter: besöken läggs ihop per länk.
    const byRef = new Map<string, { kind: "m" | "t"; visit: VisitSummary }>();
    for (const [visitor, entry] of byVisitor) {
      const visit = summarizeVisit(events.get(visitor) ?? [], entry.since);
      for (const [value, kind] of entry.refs) {
        const prev = byRef.get(value);
        byRef.set(value, { kind, visit: prev ? mergeVisits(prev.visit, visit) : visit });
      }
    }

    type Hit = { source: LeadSource; raw: Row; sentAt: string | null; visit: VisitSummary };
    const hits = new Map<string, Hit>();
    const add = (source: LeadSource, raw: Row, sentAt: string | null, visit: VisitSummary) => {
      const key = `${source}:${raw[LEAD_SOURCES[source].idCol]}`;
      const prev = hits.get(key);
      hits.set(key, prev ? { ...prev, sentAt: prev.sentAt ?? sentAt, visit: mergeVisits(prev.visit, visit) } : { source, raw, sentAt, visit });
    };

    const mailRefs = [...byRef].filter(([, v]) => v.kind === "m").map(([k]) => k);
    const queueRows: Row[] = [];
    for (const ids of chunks(mailRefs, 100)) {
      const { data, error } = await db.from("outreach_queue").select("id,source,lead_id,sent_at").in("id", ids);
      if (error) throw new Error(error.message);
      queueRows.push(...(data ?? []));
    }
    for (const source of Object.keys(LEAD_SOURCES) as LeadSource[]) {
      const def = LEAD_SOURCES[source];
      const mine = queueRows.filter((q) => q["source"] === source);
      for (const part of chunks(mine, 100)) {
        const ids = part.map((q) => (def.idCol === "cfar_nr" ? Number(q["lead_id"]) : q["lead_id"]));
        const { data, error } = await db.from(def.table).select(def.select).in(def.idCol, ids);
        if (error) throw new Error(error.message);
        for (const raw of (data ?? []) as Row[]) {
          for (const q of part.filter((x) => String(x["lead_id"]) === String(raw[def.idCol]))) {
            const ref = byRef.get(String(q["id"]).toLowerCase());
            if (ref) add(source, raw, q["sent_at"] ?? null, ref.visit);
          }
        }
      }
    }

    const tokens = [...byRef].filter(([, v]) => v.kind === "t").map(([k]) => k);
    for (const source of tokens.length ? TOKEN_SOURCES : []) {
      const def = LEAD_SOURCES[source];
      for (const part of chunks(tokens, 100)) {
        const { data, error } = await db.from(def.table).select(def.select).in("invite_token", part);
        if (error) throw new Error(error.message);
        for (const raw of (data ?? []) as Row[]) {
          const ref = byRef.get(String(raw["invite_token"]).toLowerCase());
          if (ref) add(source, raw, raw[def.contactedCol] ?? null, ref.visit);
        }
      }
    }

    const leads: WarmLead[] = [...hits.entries()].filter(([, h]) => isWarmVisit(h.visit)).map(([key, h]) => {
      const item = toLeadItem(h.source, h.raw);
      const def = LEAD_SOURCES[h.source];
      return {
        key, source: h.source, sourceLabel: def.label, listPath: def.path,
        name: item.name, company: item.company, city: item.city, phone: item.phone, email: item.email, status: item.status,
        sentAt: h.sentAt, activeMs: h.visit.activeMs, pages: h.visit.pages.slice(0, 8), clicks: h.visit.clicks, lastVisit: h.visit.lastTs,
      };
    }).sort((a, b) => b.lastVisit.localeCompare(a.lastVisit));
    return { leads, visitors: byVisitor.size };
  });
