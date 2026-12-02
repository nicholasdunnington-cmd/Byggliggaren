import PostalMime from "postal-mime";
import { LEAD_SOURCES } from "./lead-followups";
import { OUTREACH_SOURCE_KEYS, isSendableEmail, senderKeyFor, type SenderKey } from "./outreach-schedule";
import { DECLINED_STATUS, declineMatch, htmlToText, ilikeExact, isReplyCandidate } from "./reply-optout";
import { openImap, type ImapSession } from "./imap.server";
import { senderConfig } from "./outreach.server";

/**
 * Läser svaren i avsändarkontots inkorg och stryker den som svarat "nej tack": leadet får listans nej-status
 * (och försvinner därmed ur uppföljningen), planerade mejl avbryts och adressen spärras för kommande utskick.
 * Inkorgen öppnas skrivskyddat; bara svar läses, och av dem sparas adress, ämne och den igenkända formuleringen.
 */
const FIRST_SCAN_DAYS = 30;
const MAX_PER_RUN = 300;
const BODY_BYTES = 150000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const imapDate = (d: Date) => `${d.getUTCDate()}-${MONTHS[d.getUTCMonth()]}-${d.getUTCFullYear()}`;

export type ReplyScan = { ok: boolean; checked: number; declined: { email: string; matched: string; leads: number }[]; error?: string };

async function applyDecline(db: any, key: SenderKey, d: { email: string; subject: string; matched: string; receivedAt: string | null }) {
  let leads = 0;
  for (const source of OUTREACH_SOURCE_KEYS) {
    const def = LEAD_SOURCES[source];
    // Även listor med annan avsändare stryks: den som tackat nej ska inte få mejl från något av varumärkena.
    const { data, error } = await db.from(def.table).update({ status: DECLINED_STATUS[source] })
      .ilike("email", ilikeExact(d.email)).in("status", ["ny", "kontaktad"]).select(def.idCol);
    if (error) console.error("outreach replies: lead not updated", source, error.message);
    leads += data?.length ?? 0;
  }
  await db.from("outreach_queue").update({ status: "avbruten", error: "Svarade nej tack" }).eq("status", "planerad").ilike("to_email", ilikeExact(d.email));
  const { error } = await db.from("outreach_optouts").upsert({
    email: d.email, sender: key, received_at: d.receivedAt, subject: d.subject.slice(0, 200), matched: d.matched, leads_updated: leads,
  }, { onConflict: "email", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
  return leads;
}

export async function scanOutreachReplies(key: SenderKey, now = new Date()): Promise<ReplyScan> {
  const result: ReplyScan = { ok: true, checked: 0, declined: [] };
  const sender = senderConfig(key);
  if (!sender) return { ...result, ok: false, error: "Inget e-postkonto är inlagt" };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  let imap: ImapSession | null = null;
  try {
    imap = await openImap({ host: (process.env["OUTREACH_IMAP_HOST"] ?? "").trim() || "imap.one.com", port: Number(process.env["OUTREACH_IMAP_PORT"]) || 993, user: sender.user, pass: sender.pass });
    const box = await imap.examine("INBOX");
    const { data: state } = await db.from("outreach_inbox_state").select("uid_validity,last_uid").eq("sender", key).maybeSingle();
    const known = state && Number(state.uid_validity) === box.uidValidity ? Number(state.last_uid) : null;
    const found = known === null
      ? await imap.search(`SINCE ${imapDate(new Date(now.getTime() - FIRST_SCAN_DAYS * 86400000))}`)
      : (await imap.search(`UID ${known + 1}:*`)).filter((u) => u > known);
    const uids = found.slice(0, MAX_PER_RUN);
    let last = known ?? Math.max(0, box.uidNext - 1);
    if (uids.length) last = found.length > uids.length ? uids[uids.length - 1]! : Math.max(last, uids[uids.length - 1]!);

    const headers = await imap.fetch(uids, "BODY.PEEK[HEADER.FIELDS (FROM SUBJECT DATE IN-REPLY-TO AUTO-SUBMITTED)]");
    for (const uid of uids) {
      const raw = headers.get(uid);
      if (!raw) continue;
      result.checked++;
      const head = await PostalMime.parse(raw);
      const from = (head.from?.address ?? "").trim().toLowerCase();
      const subject = head.subject ?? "";
      const autoSubmitted = head.headers.find((h) => h.key === "auto-submitted")?.value ?? null;
      if (!isSendableEmail(from) || !isReplyCandidate({ from, self: sender.user, subject, inReplyTo: head.inReplyTo ?? null, autoSubmitted })) continue;
      const body = (await imap.fetch([uid], `BODY.PEEK[]<0.${BODY_BYTES}>`)).get(uid);
      const mail = body ? await PostalMime.parse(body) : null;
      const matched = declineMatch(subject, mail?.text || htmlToText(mail?.html ?? ""));
      if (!matched) continue;
      const date = head.date ? new Date(head.date) : null;
      const leads = await applyDecline(db, key, { email: from, subject, matched, receivedAt: date && !Number.isNaN(date.getTime()) ? date.toISOString() : null });
      result.declined.push({ email: from, matched, leads });
    }
    await db.from("outreach_inbox_state").upsert({ sender: key, uid_validity: box.uidValidity, last_uid: last, checked_at: now.toISOString(), last_error: null }, { onConflict: "sender" });
  } catch (e) {
    console.error("outreach replies scan failed", key, e);
    result.ok = false;
    result.error = e instanceof Error ? e.message : "Okänt fel";
    await db.from("outreach_inbox_state").update({ last_error: result.error.slice(0, 300) }).eq("sender", key);
  } finally {
    await imap?.close();
  }
  return result;
}

/** Alla inlagda avsändarkonton. Med minAgeMinutes hoppas konton över som nyss kontrollerats. */
export async function scanAllOutreachReplies(minAgeMinutes = 0, now = new Date()) {
  const keys = [...new Set(OUTREACH_SOURCE_KEYS.map(senderKeyFor))].filter((k) => senderConfig(k));
  const out: Partial<Record<SenderKey, ReplyScan>> = {};
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  for (const k of keys) {
    if (minAgeMinutes > 0) {
      const { data } = await (supabaseAdmin as any).from("outreach_inbox_state").select("checked_at").eq("sender", k).maybeSingle();
      if (data && now.getTime() - new Date(data.checked_at).getTime() < minAgeMinutes * 60000) continue;
    }
    out[k] = await scanOutreachReplies(k, now);
  }
  return out;
}
