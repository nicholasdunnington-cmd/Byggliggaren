import { craftInboxReady } from "./craft-leads";
import { mailSenderPerson, NEW_MAIL_SENDER } from "./mail-sender-person";
import { LEAD_SOURCES, followupHtml, followupWithOriginal, leadMailHtml, originalEmail, toLeadItem } from "./lead-followups";
import { tagLeadLinks } from "./warm-leads";
import { buildMimeMessage } from "./mime-message";
import {
  OUTREACH_GROUPS, OUTREACH_MAX_ATTEMPTS, OUTREACH_RUN_LIMIT, SENDER_LABELS, contactedPatch, firstMailSkipReason, followupPatch,
  followupSkipReason, isOutreachSource, isRedDay, isSendableEmail, isWithinSendWindow, senderKeyFor, stockholmDate,
  type OutreachMailType, type OutreachSource, type SenderKey,
} from "./outreach-schedule";
import { leadIdentityNames, sharedAddressConflict } from "./company-name-match";
import { SmtpError, openSmtp, type SmtpSession } from "./smtp.server";

/**
 * Schemalagda säljmejl skickas via kundens eget e-postkonto (inte appens kvitto- och
 * inloggningsmejl), så att uppsökande mejl aldrig påverkar leveransen av kundmejlen.
 */
/** `account` är kontot som faktiskt loggas in: Restaurangboken lånar Byggliggarens konto när det inte har ett eget. */
export type Sender = { key: SenderKey; account: SenderKey; host: string; port: number; imapHost: string; imapPort: number; user: string; pass: string; fromName: string };

const env = (name: string) => (process.env[name] ?? "").trim();
/** Läses per anrop: process.env finns inte på modulnivå i den publicerade appen. */
// Entreprenadkoll har ett eget konto på sin egen domän och lånar aldrig något av de andra.
const accountPrefix = (account: SenderKey) => (account === "restaurangboken" ? "OUTREACH_RB" : account === "entreprenadkoll" ? "OUTREACH_EK" : "OUTREACH");
export function senderConfig(key: SenderKey, firstSentAt?: string | null): Sender | null {
  const read = (account: SenderKey) => {
    const prefix = `${accountPrefix(account)}_SMTP`;
    const user = (process.env[`${prefix}_USER`] ?? "").trim();
    const pass = process.env[`${prefix}_PASSWORD`] ?? "";
    return isSendableEmail(user) && pass ? { account, user, pass } : null;
  };
  // Restauranglistorna går via Byggliggarens konto tills Restaurangboken får ett eget; mejlet är ändå signerat Restaurangboken.
  const login = read(key) ?? (key === "restaurangboken" ? read("byggliggaren") : null);
  if (!login) return null;
  return {
    key, ...login,
    // Ett konto kan ligga hos en annan e-postleverantör än de övriga: då anges dess egna servrar, annars gäller de gemensamma.
    host: env(`${accountPrefix(login.account)}_SMTP_HOST`) || env("OUTREACH_SMTP_HOST") || "send.one.com",
    port: Number(env(`${accountPrefix(login.account)}_SMTP_PORT`)) || Number(env("OUTREACH_SMTP_PORT")) || 465,
    imapHost: env(`${accountPrefix(login.account)}_IMAP_HOST`) || env("OUTREACH_IMAP_HOST") || "imap.one.com",
    imapPort: Number(env(`${accountPrefix(login.account)}_IMAP_PORT`)) || Number(env("OUTREACH_IMAP_PORT")) || 993,
    fromName: `${firstSentAt ? mailSenderPerson(firstSentAt) : NEW_MAIL_SENDER}, ${SENDER_LABELS[key]}`,
  };
}

/** `ref` är utskicksradens id: länkarna märks med det så att ett senare besök kan kopplas till rätt lead. */
function mime(sender: Sender, to: string, mail: { subject: string; body: string }, html?: string, ref?: string) {
  const id = crypto.randomUUID();
  const htmlBody = html ?? leadMailHtml(mail.body);
  return buildMimeMessage({
    fromName: sender.fromName, fromEmail: sender.user, to, subject: mail.subject,
    text: ref ? tagLeadLinks(mail.body, ref) : mail.body, html: ref ? tagLeadLinks(htmlBody, ref, true) : htmlBody,
    messageId: `${id}@${sender.user.split("@")[1]}`, date: new Date(), boundary: `=_${id.replace(/-/g, "")}`,
  });
}

/** Testmejl till det egna kontot, för att kontrollera adress och lösenord innan något går till ett lead. */
export async function sendOutreachTest(key: SenderKey): Promise<{ ok: boolean; to?: string; error?: string }> {
  const sender = senderConfig(key);
  if (!sender) return { ok: false, error: `Inget e-postkonto är inlagt för ${SENDER_LABELS[key]}.` };
  let session: SmtpSession | null = null;
  try {
    session = await openSmtp(sender);
    await session.send(sender.user, sender.user, mime(sender, sender.user, {
      subject: "Testmejl från superadmin – utskicken fungerar",
      body: ["Hej!", "", "Det här är ett testmejl från Schemalagda utskick i superadmin.", "", "Kom det fram ser avsändare, å ä ö och länkar ut som de ska:", key === "entreprenadkoll" ? "https://entreprenadkoll.se/" : "https://byggliggaren.com/", "", "Inget mejl har gått till något lead."].join("\n"),
    }));
    return { ok: true, to: sender.user };
  } catch (e) {
    console.error("outreach test failed", e);
    return { ok: false, error: e instanceof Error ? e.message : "Okänt fel" };
  } finally {
    await session?.close();
  }
}

type QueueRow = { mail_variant: "A" | "B" | null; id: string; source: string; lead_id: string; attempts: number; mail_type: OutreachMailType };

/** Körs av schemat var femte minut 07–16 när något är planerat. Dagskvoterna låses atomiskt i databasen. */
export async function processOutreachDue(now = new Date()) {
  const result = { sent: 0, firstSent: 0, followupsSent: 0, skipped: 0, failed: 0, deferred: 0, note: "" };
  if (!isWithinSendWindow(now)) { result.note = "utanför 07–16"; return result; }
  // Röda dagar och stora aftnar går inga säljmejl, även om något råkat planeras då; de väntar till nästa sänddag.
  if (isRedDay(stockholmDate(now))) { result.note = "röd dag"; return result; }
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const queue = () => db.from("outreach_queue");

  // En rad som fastnat mitt i en sändning skickas aldrig om automatiskt: mejlet kan redan ha gått iväg.
  await queue().update({ status: "misslyckad", error: "Avbröts mitt i sändningen. Kontrollera om mejlet gått iväg innan du försöker igen." })
    .eq("status", "skickar").lt("claimed_at", new Date(now.getTime() - 15 * 60000).toISOString());

  // Entreprenadkoll skickar inte förrän alla nya svar har kunnat kontrolleras.
  let ekInboxReady = false;
  try {
    const { scanAllOutreachReplies } = await import("./outreach-replies.server");
    const scans = await scanAllOutreachReplies(30, now);
    ekInboxReady = craftInboxReady(scans.entreprenadkoll);
  } catch (e) { console.error("outreach: inbox check failed", e); }

  const sessions = new Map<SenderKey, SmtpSession>();
  const dead = new Set<SenderKey>();
  try {
    for (const [group, mailType] of OUTREACH_GROUPS.flatMap((g) => (["forsta", "uppfoljning"] as OutreachMailType[]).map((t) => [g, t] as const))) {
      if (group === "entreprenadkoll" && !ekInboxReady) { result.note = "Entreprenadkoll väntar på fullständig inkorgskontroll"; continue; }
      // Funktionen räknar gruppens egen dagskvot och gör anspråk på raderna i samma transaktion.
      const { data: claimedRows, error } = await db.rpc("claim_outreach_batch", {
        _mail_type: mailType, _now: now.toISOString(), _limit: OUTREACH_RUN_LIMIT, _group: group,
      });
      if (error) throw new Error(error.message);

      for (const row of (claimedRows ?? []) as QueueRow[]) {
        const finish = (patch: Record<string, unknown>) => queue().update(patch).eq("id", row.id);
        const requeue = (message: string) => finish(row.attempts >= OUTREACH_MAX_ATTEMPTS
          ? { status: "misslyckad", error: message } : { status: "planerad", error: message });

        if (!isOutreachSource(row.source)) { await finish({ status: "hoppad", error: "Okänd lista" }); result.skipped++; continue; }
        const source: OutreachSource = row.source;
        const def = LEAD_SOURCES[source];
        const senderKey = senderKeyFor(source);
        const sender = senderConfig(senderKey);
        if (!sender || dead.has(sender.account)) {
          await requeue(sender ? "E-postkontot svarade inte, nytt försök görs" : `Inget e-postkonto är inlagt för ${SENDER_LABELS[senderKey]}`);
          result.deferred++;
          continue;
        }

        const leadId = def.idCol === "cfar_nr" ? Number(row.lead_id) : row.lead_id;
        const { data: raw } = await db.from(def.table).select(`${def.select},dismissed_at${"stage" in def ? ",stage" : ""}`).eq(def.idCol, leadId).maybeSingle();
        let skip = mailType === "forsta" ? firstMailSkipReason(source, raw) : followupSkipReason(source, raw, now);
        const to = skip ? "" : String(raw.email).trim();
        if (!skip) {
          const { data: suppressed } = await db.from("suppressed_emails").select("id").eq("email", to.toLowerCase()).maybeSingle();
          if (suppressed) skip = "Adressen har avböjt mejl";
          const { data: optout } = await db.from("outreach_optouts").select("email,reason").eq("email", to.toLowerCase()).maybeSingle();
          if (optout) skip = optout.reason === "studs" ? "Ett tidigare mejl studsade – adressen tar inte emot mejl" : "Svarade nej tack";
        }
        if (!skip) {
          // Samma adress hos ett orelaterat företag i listan betyder att adressen kan vara någon annans: då nämner mejlet fel namn.
          const { data: same, error: sameErr } = await db.from(def.table).select(def.select)
            .ilike("email", to.replace(/[\\%_]/g, "\\$&")).neq(def.idCol, leadId).limit(50);
          if (sameErr) { await requeue("Adresskontrollen gick inte att göra, nytt försök görs"); result.deferred++; continue; }
          const clash = sharedAddressConflict(leadIdentityNames(raw), to, (same ?? []).map(leadIdentityNames), raw.city ?? raw.kommun ?? null);
          if (clash) skip = `Adressen delas med ${clash} – oklart vems den är`;
        }
        const item = skip ? null : toLeadItem(source, source === "hantverkare" && mailType === "forsta" ? { ...raw, outreach_variant: row.mail_variant } : raw);
        const mail = skip || !item ? null : mailType === "forsta" ? originalEmail(item) : followupWithOriginal(item);
        if (mailType === "uppfoljning" && item) {
          sender.fromName = `${mailSenderPerson(item.contactedAt ?? "unknown")}, ${SENDER_LABELS[senderKey]}`;
        }
        if (!skip && (!mail?.subject || !mail.body)) skip = "Inget färdigt mejl för listan";
        if (skip || !mail || !item) { await finish({ status: "hoppad", error: skip }); result.skipped++; continue; }

        try {
          // En inloggning per konto, även när två avsändare delar konto.
          let session = sessions.get(sender.account);
          if (!session) { session = await openSmtp(sender); sessions.set(sender.account, session); }
          await session.send(sender.user, to, mime(sender, to, mail, mailType === "uppfoljning" ? followupHtml(item) : undefined, row.id));
        } catch (e) {
          const err = e instanceof SmtpError ? e : new SmtpError(e instanceof Error ? e.message : "Okänt fel", 0, true);
          console.error("outreach send failed", row.id, err.code, err.message);
          const temporary = err.fatal || (err.code >= 400 && err.code < 500);
          if (temporary) {
            // Inloggning, anslutning eller tillfälligt stopp hos leverantören: försök igen senare, och sluta för den här avsändaren.
            await requeue(err.message);
            result.deferred++;
            dead.add(sender.account);
            await sessions.get(sender.account)?.close();
            sessions.delete(sender.account);
          } else {
            await finish({ status: "misslyckad", error: err.message });
            result.failed++;
          }
          continue;
        }

        const sentAt = new Date();
        await finish({ status: "skickad", sent_at: sentAt.toISOString(), subject: mail.subject, to_email: to, error: null });
        let markQuery = db.from(def.table).update(mailType === "forsta" ? { ...contactedPatch(source, sentAt), ...(source === "hantverkare" ? { outreach_variant: row.mail_variant } : {}) } : followupPatch(source, sentAt)).eq(def.idCol, leadId);
        if (mailType === "uppfoljning" && def.followupCol) markQuery = markQuery.is(def.followupCol, null);
        const { error: markError } = await markQuery;
        if (markError) console.error("outreach: lead could not be marked", mailType, source, row.lead_id, markError.message);
        result.sent++;
        if (mailType === "forsta") result.firstSent++; else result.followupsSent++;
      }
    }
  } finally {
    for (const s of sessions.values()) await s.close();
  }
  return result;
}
