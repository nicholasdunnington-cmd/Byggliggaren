/** Personal sender changed on request; existing conversations retain their original person. */
export const MAIL_SENDER_CHANGED_AT = "2026-12-29T14:08:00Z";
export const NEW_MAIL_SENDER = "Thomas";
export function mailSenderPerson(firstSentAt?: string | null): "Thomas" | "Nicholas" {
  if (!firstSentAt) return NEW_MAIL_SENDER;
  const sent = Date.parse(firstSentAt);
  // Unknown historical dates must not silently rename an existing conversation.
  return !Number.isFinite(sent) || sent <= Date.parse(MAIL_SENDER_CHANGED_AT) ? "Nicholas" : NEW_MAIL_SENDER;
}

/** Only sender signatures/introduction, never recipient names or email addresses. */
export function withMailSender<T extends { body: string }>(mail: T, firstSentAt?: string | null): T {
  const person = mailSenderPerson(firstSentAt);
  return { ...mail, body: mail.body
    .replace(/^(\/\s*)?(?:Thomas|Nicholas)(?=$|[, –])/gm, (_match, prefix: string | undefined) => `${prefix ?? ""}${person}`)
    .replace(/Jag heter (?:Thomas|Nicholas)\b/g, `Jag heter ${person}`) };
}