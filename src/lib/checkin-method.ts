/** Browser-safe: hur personalen checkar in på ett verksamhetsställe. Valet finns bara i Restaurangboken. */
export type CheckinMethod = "both" | "kiosk" | "mobile";

export const CHECKIN_METHODS: { value: CheckinMethod; title: string; text: string }[] = [
  { value: "both", title: "Surfplatta och egen mobil", text: "Personalen väljer själv: stämpelklockan på plats eller den egna mobilen." },
  { value: "kiosk", title: "Enbart gemensam surfplatta", text: "All in- och utcheckning sker på stämpelklockan på plats. Egen mobil är låst." },
  { value: "mobile", title: "Enbart egen mobil", text: "Personalen skannar QR-koden eller checkar in under Mina pass. Ingen surfplatta behövs." },
];

/** Nyckeln i stämpelklockans länk. */
export const KIOSK_KEY_RE = /^[a-f0-9]{16,64}$/;

/** Övriga sajter har alltid båda sätten, oavsett vad som står på raden. */
export function projectCheckinMethod(p: { site_brand?: string | null; checkin_method?: string | null } | null | undefined): CheckinMethod {
  if (p?.site_brand !== "personalloggen") return "both";
  return p.checkin_method === "kiosk" || p.checkin_method === "mobile" ? p.checkin_method : "both";
}

/**
 * null = stämplingen är tillåten. En surfplatta räknas som stämpelklocka först när den öppnats
 * med verksamhetens nyckel (paired), så att stämpelklockans adress inte räcker i en egen mobil.
 */
export function checkinBlock(method: CheckinMethod, source: { kiosk: boolean; paired: boolean }): "tablet_only" | "phone_only" | null {
  if (method === "kiosk") return source.kiosk && source.paired ? null : "tablet_only";
  if (method === "mobile") return source.kiosk ? "phone_only" : null;
  return null;
}
