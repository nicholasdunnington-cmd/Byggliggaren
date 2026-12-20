import { deliveryChannel, type EkContact, type EkDelivery } from "@/lib/ek-delivery";

export function EkDeliveryChoice({ contact, value, onChange }: { contact: EkContact; value: EkDelivery; onChange: (value: EkDelivery) => void }) {
  if (!contact.customer_phone?.trim() || !contact.customer_email?.trim()) return null;
  const selected = deliveryChannel(contact, value);
  return <div className="ek-seg" role="group" aria-label="Skicka till kunden med">
    <button type="button" aria-pressed={selected === "sms"} onClick={() => onChange("sms")}>SMS</button>
    <button type="button" aria-pressed={selected === "email"} onClick={() => onChange("email")}>E-post</button>
  </div>;
}