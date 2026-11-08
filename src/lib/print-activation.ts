/** Dagens datum (ÅÅÅÅ-MM-DD) i svensk tid, för att jämföra med projektets startdatum. */
export function stockholmToday(now: Date): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
