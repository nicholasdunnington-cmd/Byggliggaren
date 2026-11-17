/** Browser-safe helpers for KA/byggledare/projektledare leads (Byggliggaren). */
export const PM_ROLES = { ka: "Kontrollansvarig (KA)", byggledare: "Byggledare", projektledare: "Projektledare", besiktning: "Besiktningsman" } as const;
export type PmRole = keyof typeof PM_ROLES;
export const PM_SOURCES = { rise: "RISE-registret", kiwa: "Kiwa-registret", boverket: "Boverket", sbr: "SBR", scb: "SCB (teknisk konsult)", manuell: "Manuell" } as const;
export type PmSource = keyof typeof PM_SOURCES;
/** SNI 71121 – bygg- och anläggningsteknisk konsultverksamhet. */
export const PM_SCB_SNI = "71121";
export const PM_SIGNUP_URL = "https://byggliggaren.com/fastighetsbolag";

type MailRow = { name: string; company_name?: string | null; role: string };
export function pmPartnerEmail(r: MailRow) {
  const first = r.name.trim().split(/\s+/)[0] || "";
  const ka = r.role === "ka";
  return {
    subject: ka ? "Tips till era kontrollplaner – personalliggare för byggherren" : "Tips till era byggen – personalliggare för byggherren",
    body: [
      `Hej${first && !/\b(ab|hb|kb)\b/i.test(r.name) ? ` ${first}` : ""}!`,
      "",
      ka
        ? "Jag hör av mig eftersom ni som kontrollansvarig ofta möter byggherrar, inte minst bostadsrättsföreningar, som inte känner till att byggarbetsplatsen ska anmälas och att en personalliggare krävs när projektet överstiger fyra prisbasbelopp."
        : "Jag hör av mig eftersom ni som bygg- och projektledare ofta driver projekt åt byggherrar, inte minst bostadsrättsföreningar, där kravet på personalliggare lätt glöms bort.",
      "",
      "Vi driver Byggliggaren, en svensk digital personalliggare som möter Skatteverkets krav. Hantverkarna checkar in med mobilen via en QR-kod på bygget, utan extra hårdvara, och liggaren kan visas direkt vid en kontroll.",
      "",
      "Ni kan bjudas in som administratör på projektet och se vilka som är incheckade inför era platsbesök. Det är också en enkel rad att lägga in i förfrågningsunderlaget.",
      "",
      "Här finns en kort sammanfattning för byggherren:",
      PM_SIGNUP_URL,
      "",
      "Första månaden är kostnadsfri, därefter 299 kr/mån exkl. moms per projekt utan bindningstid.",
      "",
      "Hör gärna av er om ni vill ha ett upplägg för flera projekt.",
      "",
      "Vänliga hälsningar,",
      "Nicholas",
      "Byggliggaren",
      "info@byggliggaren.com",
      "",
      "Vill ni inte ha fler tips från mig? Svara bara \"nej tack\" så stryker jag er direkt.",
    ].join("\n"),
  };
}
