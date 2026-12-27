import PostalMime from "postal-mime";
import { LEAD_SOURCES } from "./lead-followups";
import { OUTREACH_SOURCE_KEYS, isSendableEmail, senderKeyFor, type SenderKey } from "./outreach-schedule";
import { DECLINED_STATUS, declineMatch, htmlToText, ilikeExact, isReplyCandidate } from "./reply-optout";
import { isBounceCandidate, parseBounce } from "./outreach-bounce";
import { openImap, type ImapSession } from "./imap.server";
import { senderConfig } from "./outreach.server";

/**
 * Läser svaren i avsändarkontots inkorg och stryker den som svarat "nej tack": leadet får listans nej-status
 * (och försvinner därmed ur uppföljningen), planerade mejl avbryts och adressen spärras för kommande utskick.
 * Detsamma gäller en adress vars utskick studsat för gott (leveransrapport med definitivt fel), men bara om vi
 * verkligen har skickat ett utskick dit, så att en påhittad rapport aldrig kan stryka någon annans lead.
 * Inkorgen öppnas skrivskyddat; bara svar läses, och av dem sparas adress, ämne och den igenkända formuleringen.
 */
const FIRST_SCAN_DAYS = 30;
const MAX_PER_RUN = 300;
const BODY_BYTES = 150000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const imapDate = (d: Date) => `${d.getUTCDate()}-${MONTHS[d.getUTCMonth()]}-${d.getUTCFullYear()}`;

type Stopped = { email: string; matched: string; leads: number };
export type ReplyScan = { ok: boolean; checked: number; declined: Stopped[]; bounced: Stopped[]; pending?: boolean; error?: string };
export type StopReason = "nej_tack" | "studs";
const QUEUE_NOTE: Record<StopReason, string> = { nej_tack: "Svarade nej tack", studs: "Mejlet studsade – adressen tar inte emot mejl" };

async function applyStop(db: any, key: SenderKey, reason: StopReason, d: { email: string; subject: string; matched: string; receivedAt: string | null }) {
  let leads = 0;
  for (const source of OUTREACH_SOURCE_KEYS) {
    const def = LEAD_SOURCES[source];
    // Även listor med annan avsändare stryks: den som tackat nej, eller vars adress inte finns, ska inte få mejl från något av varumärkena.
    const { data, error } = await db.from(def.table).update({ status: DECLINED_STATUS[source] })
      .ilike("email", ilikeExact(d.email)).in("status", ["ny", "kontaktad"]).select(def.idCol);
    if (error) console.error("outreach replies: lead not updated", source, error.message);
    leads += data?.length ?? 0;
  }
  await db.from("outreach_queue").update({ status: "avbruten", error: QUEUE_NOTE[reason] }).eq("status", "planerad").ilike("to_email", ilikeExact(d.email));
  const { error } = await db.from("outreach_optouts").upsert({
    email: d.email, sender: key, received_at: d.receivedAt, subject: d.subject.slice(0, 200), matched: d.matched.slice(0, 200), leads_updated: leads, reason,
  }, { onConflict: "email", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
  return leads;
}

export async function scanOutreachReplies(key: SenderKey, now = new Date()): Promise<ReplyScan> {
  const result: ReplyScan = { ok: true, checked: 0, declined: [], bounced: [] };
  const sender = senderConfig(key);
  if (!sender) return { ...result, ok: false, error: "Inget e-postkonto är inlagt" };
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  let imap: ImapSession | null = null;
  try {
    imap = await openImap({ host: sender.imapHost, port: sender.imapPort, user: sender.user, pass: sender.pass });
    const box = await imap.examine("INBOX");
    const { data: state } = await db.from("outreach_inbox_state").select("uid_validity,last_uid,bounce_scan_done").eq("sender", key).maybeSingle();
    // Första gången studsar läses görs en omläsning av de senaste veckorna, så att redan inkomna leveransrapporter också fångas.
    const known = state && state.bounce_scan_done && Number(state.uid_validity) === box.uidValidity ? Number(state.last_uid) : null;
    const found = known === null
      ? await imap.search(`SINCE ${imapDate(new Date(now.getTime() - FIRST_SCAN_DAYS * 86400000))}`)
      : (await imap.search(`UID ${known + 1}:*`)).filter((u) => u > known);
    const uids = found.slice(0, MAX_PER_RUN);
    result.pending = found.length > uids.length;
    let last = known ?? Math.max(0, box.uidNext - 1);
    if (uids.length) last = found.length > uids.length ? uids[uids.length - 1]! : Math.max(last, uids[uids.length - 1]!);

    const headers = await imap.fetch(uids, "BODY.PEEK[HEADER.FIELDS (FROM SUBJECT DATE IN-REPLY-TO AUTO-SUBMITTED CONTENT-TYPE X-FAILED-RECIPIENTS)]");
    for (const uid of uids) {
      const raw = headers.get(uid);
      if (!raw) continue;
      result.checked++;
      const head = await PostalMime.parse(raw);
      const from = (head.from?.address ?? "").trim().toLowerCase();
      const subject = head.subject ?? "";
      const header = (name: string) => head.headers.find((h) => h.key === name)?.value ?? null;
      const autoSubmitted = header("auto-submitted");
      const date = head.date ? new Date(head.date) : null;
      const receivedAt = date && !Number.isNaN(date.getTime()) ? date.toISOString() : null;
      if (isBounceCandidate({ from: `${head.from?.name ?? ""} <${from}>`, contentType: header("content-type"), failedRecipients: header("x-failed-recipients") })) {
        const report = (await imap.fetch([uid], `BODY.PEEK[]<0.${BODY_BYTES}>`)).get(uid);
        const bounce = report ? parseBounce(report.toString("latin1"), { self: sender.user, subject }) : null;
        for (const email of bounce?.recipients ?? []) {
          if (!isSendableEmail(email)) continue;
          const { data: sent } = await db.from("outreach_queue").select("id").eq("status", "skickad").ilike("to_email", ilikeExact(email)).limit(1);
          if (!sent?.length) continue;
          const leads = await applyStop(db, key, "studs", { email, subject, matched: bounce?.reason || "Mejlet kunde inte levereras", receivedAt });
          result.bounced.push({ email, matched: bounce?.reason ?? "", leads });
        }
        continue;
      }
      if (!isSendableEmail(from) || !isReplyCandidate({ from, self: sender.user, subject, inReplyTo: head.inReplyTo ?? null, autoSubmitted })) continue;
      const body = (await imap.fetch([uid], `BODY.PEEK[]<0.${BODY_BYTES}>`)).get(uid);
      const mail = body ? await PostalMime.parse(body) : null;
      const matched = declineMatch(subject, mail?.text || htmlToText(mail?.html ?? ""));
      if (!matched) continue;
      const leads = await applyStop(db, key, "nej_tack", { email: from, subject, matched, receivedAt });
      result.declined.push({ email: from, matched, leads });
    }
    await db.from("outreach_inbox_state").upsert({ sender: key, uid_validity: box.uidValidity, last_uid: last, checked_at: now.toISOString(), last_error: null, bounce_scan_done: true }, { onConflict: "sender" });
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
  const keys = [...new Set(OUTREACH_SOURCE_KEYS.map(senderKeyFor))]
    // Ett delat konto läses en gång, under den avsändare som äger det.
    .filter((k) => senderConfig(k)?.account === k);
  const out: Partial<Record<SenderKey, ReplyScan>> = {};
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  for (const k of keys) {
    if (minAgeMinutes > 0 && k !== "entreprenadkoll") {
      const { data } = await (supabaseAdmin as any).from("outreach_inbox_state").select("checked_at").eq("sender", k).maybeSingle();
      if (data && now.getTime() - new Date(data.checked_at).getTime() < minAgeMinutes * 60000) continue;
    }
    out[k] = await scanOutreachReplies(k, now);
  }
  return out;
}
