import { smsLink, smsText } from "./ek-jobs";

export type EkDelivery = "sms" | "email" | "copy";
export type EkContact = { customer_phone?: string; customer_email?: string };
export const validCustomerEmail = (email: string) => !email.trim() || (email.trim().length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()));

export function deliveryChannel(contact: EkContact, preferred?: EkDelivery): EkDelivery {
  if (preferred === "email" && contact.customer_email?.trim()) return "email";
  if (contact.customer_phone?.trim()) return "sms";
  return contact.customer_email?.trim() ? "email" : "copy";
}

export function emailLink(email: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function customerDelivery(contact: EkContact, input: { kind: "avtal" | "tillagg"; firmName: string; customerName: string; address: string; url: string }, preferred?: EkDelivery) {
  const channel = deliveryChannel(contact, preferred);
  const text = smsText(input);
  const subject = `${input.kind === "avtal" ? "Offert & avtalsbekräftelse" : "Tillägg till offert"}${input.address.trim() ? ` – ${input.address.trim()}` : ""}`;
  const body = `${text}\n\nVia länken kan du läsa offerten och tillhörande villkor innan du lämnar ditt klartecken.\n\nVänliga hälsningar\n${input.firmName.trim() || "Din hantverkare"}`;
  return { channel, text: channel === "email" ? body : text, href: channel === "email" ? emailLink(contact.customer_email ?? "", subject, body) : channel === "sms" ? smsLink(contact.customer_phone ?? "", text) : null };
}

export const deliveryLabel = (channel: EkDelivery) => channel === "email" ? "Skicka via e-post" : channel === "sms" ? "Skicka via SMS" : "Kopiera kundlänk";
export const deliveryNote = (channel: EkDelivery) => channel === "email" ? "Ditt mejlprogram öppnas med kundens adress och offertlänk ifyllda. Du trycker själv på skicka." : channel === "sms" ? "SMS:et öppnas i din telefon med kundens länk ifylld. Du trycker själv på skicka." : "Meddelandet med kundens länk kopieras, så att du kan klistra in det.";