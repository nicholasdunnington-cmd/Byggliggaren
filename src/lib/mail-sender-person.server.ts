import { mailSenderPerson } from "./mail-sender-person";

/** Separate legacy workshop campaign: resolve the original sent email, not today's reminder date. */
export async function workshopReminderSender(db: any, email: string) {
  const { data, error } = await db.from("email_send_log").select("created_at")
    .eq("template_name", "bilverkstad-outreach").ilike("recipient_email", email.replace(/[\\%_]/g, "\\$&"))
    .in("status", ["sent", "opened", "clicked"]).order("created_at", { ascending: true }).limit(1).maybeSingle();
  if (error) throw new Error("Kunde inte kontrollera ursprungsmejlets avsändare");
  return mailSenderPerson(data?.created_at ?? "unknown");
}