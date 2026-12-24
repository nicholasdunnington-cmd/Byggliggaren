import * as React from "react";
import { render } from "@react-email/components";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { template } from "./email-templates/ek-customer-quote";
import { approvalIsFresh } from "./ek-approval-notice";
import { senderConfig } from "./outreach.server";
import { isSendableEmail } from "./outreach-schedule";
import { openSmtp, type SmtpSession } from "./smtp.server";
import { buildMimeMessage } from "./mime-message";

const LABEL = "ek-customer-quote";

/** Only a stored, freshly approved quote can send to its stored customer. Never borrows another brand's sender. */
export async function sendEkCustomerQuote(token: string, now: Date): Promise<boolean> {
  let session: SmtpSession | null = null;
  let claimedId: string | null = null;
  try {
    const { data: job, error } = await supabaseAdmin.from("ek_jobs")
      .select("id, token, status, approved_at, customer_email, customer_name, firm_name, address")
      .eq("token", token).maybeSingle();
    if (error || !job || !["godkant", "klart"].includes(job.status) || !approvalIsFresh(job.approved_at, now)) return false;
    const to = (job.customer_email ?? "").trim().toLowerCase();
    const sender = senderConfig("entreprenadkoll");
    if (!isSendableEmail(to) || !sender || sender.user.split("@")[1]?.toLowerCase() !== "entreprenadkoll.eu") return false;
    const suppressed = await supabaseAdmin.from("suppressed_emails").select("id").eq("email", to).maybeSingle();
    if (suppressed.error || suppressed.data) return false;

    const props = { customerName: job.customer_name, firmName: job.firm_name, address: job.address,
      approvedAt: new Intl.DateTimeFormat("sv-SE", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Stockholm" }).format(new Date(job.approved_at!)),
      quoteUrl: `https://entreprenadkoll.eu/a/${job.token}` };
    const element = React.createElement(template.component, props);
    const html = await render(element);
    const text = await render(element, { plainText: true });
    const messageId = `${LABEL}-${job.id}@entreprenadkoll.eu`;
    // The existing log's UUID primary key claims this quote atomically, independently of the owner's notice.
    // Keep failed/ambiguous claims: automatic replay could duplicate a message already accepted by SMTP.
    const claim = await supabaseAdmin.from("email_send_log").insert({ id: job.id, message_id: messageId, template_name: LABEL, recipient_email: to, status: "pending" });
    if (claim.error) return false;
    claimedId = job.id;
    session = await openSmtp(sender);
    await session.send(sender.user, to, buildMimeMessage({ fromName: "Entreprenadkoll", fromEmail: sender.user, to,
      subject: template.subject, html, text, messageId, date: now, boundary: `=_ek_${job.id.replace(/-/g, "")}` }));
    await supabaseAdmin.from("email_send_log").update({ status: "sent" }).eq("id", job.id);
    return true;
  } catch {
    if (claimedId) await supabaseAdmin.from("email_send_log").update({ status: "failed", error_message: "Offertbekräftelsen kunde inte bekräftas skickad via Entreprenadkolls e-postkonto. Kontrollera leveransen före nytt försök." }).eq("id", claimedId);
    console.error("ek-customer-quote: sending failed");
    return false;
  } finally {
    await session?.close().catch(() => undefined);
  }
}
