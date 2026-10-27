/** Stockholm wall time, independent of the viewer's device timezone. */
export function stockholmInput(iso: string) {
  const parts = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}
export function stockholmIso(value: string, offset: "auto" | "summer" | "winter" = "auto") {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) throw new Error("Ange en giltig tidpunkt.");
  const candidates = ["+01:00", "+02:00"].map(o => new Date(value + o)).filter(d => Number.isFinite(d.getTime()) && stockholmInput(d.toISOString()) === value);
  if (!candidates.length) throw new Error("Tidpunkten finns inte i svensk tid vid sommartidsomställningen.");
  if (candidates.length > 1 && offset === "auto") throw new Error("Tidpunkten förekommer två gånger. Välj sommartid eller vintertid.");
  const selected = offset === "summer" ? candidates[candidates.length - 1] : candidates[0];
  return selected.toISOString();
}