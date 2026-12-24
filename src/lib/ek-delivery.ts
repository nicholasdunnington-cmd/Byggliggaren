import { smsLink, smsText } from "./ek-jobs";

export type EkDelivery = "sms" | "email" | "copy";
export type EkContact = { customer_phone?: string; customer_email?: string };
export const validCustomerEmail = (email: string) => !email.trim() || (email.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));

export function deliveryChannel(contact: EkContact, preferred?: EkDelivery): EkDelivery {
  if (preferred === "email" && contact.customer_email?.trim()) return "email";
  if (contact.customer_phone?.trim()) return "sms";
  return contact.customer_email?.trim() ? "email" : "copy";
}

/**
 * Opens the craftsman's own mail program. Written for Outlook as well as Apple Mail and Gmail: the address keeps its
 * "@" (Outlook leaves the recipient empty when it is percent-encoded) and lines end with CRLF, as mail links require.
 */
export function emailLink(email: string, subject: string, body: string): string {
  const to = encodeURIComponent(email.trim()).replace(/%40/g, "@");
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body.replace(/\r?\n/g, "\r\n"))}`;
}

/** The mail text: short lines and the link alone on its own line, so every mail program makes it clickable. */
export function emailText(input: { kind: "avtal" | "tillagg"; firmName: string; customerName: string; url: string }): string {
  const first = input.customerName.trim().split(/\s+/)[0] ?? "";
  const from = input.firmName.trim() || "Din hantverkare";
  return [
    `Hej${first ? ` ${first}` : ""}!`,
    "",
    `${from} har skickat ${input.kind === "avtal" ? "ett avtal" : "ett tillägg"} för jobbet. Läs och godkänn här:`,
    input.url,
    "",
    "Via länken kan du läsa offerten och tillhörande villkor innan du lämnar ditt klartecken.",
    "",
    "Vänliga hälsningar",
    from,
  ].join("\n");
}

/** Plain characters only in the subject: some Outlook versions garble dashes and "&" from a mail link. */
export function emailSubject(input: { kind: "avtal" | "tillagg"; address: string }): string {
  return `${input.kind === "avtal" ? "Offert och avtalsbekräftelse" : "Tillägg till offert"}${input.address.trim() ? ` - ${input.address.trim()}` : ""}`;
}

export function customerDelivery(contact: EkContact, input: { kind: "avtal" | "tillagg"; firmName: string; customerName: string; address: string; url: string }, preferred?: EkDelivery) {
  const channel = deliveryChannel(contact, preferred);
  const text = smsText(input);
  const body = emailText(input);
  return { channel, text: channel === "email" ? body : text, href: channel === "email" ? emailLink(contact.customer_email ?? "", emailSubject(input), body) : channel === "sms" ? smsLink(contact.customer_phone ?? "", text) : null };
}

export const deliveryLabel = (channel: EkDelivery) => channel === "email" ? "Skicka via e-post" : channel === "sms" ? "Skicka via SMS" : "Kopiera kundlänk";
export const deliveryNote = (channel: EkDelivery) => channel === "email" ? "Ditt mejlprogram öppnas med kundens adress och offertlänk ifyllda. Du trycker själv på skicka." : channel === "sms" ? "SMS:et öppnas i din telefon med kundens länk ifylld. Du trycker själv på skicka." : "Meddelandet med kundens länk kopieras, så att du kan klistra in det.";