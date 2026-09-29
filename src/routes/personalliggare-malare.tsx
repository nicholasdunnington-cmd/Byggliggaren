import { createFileRoute } from "@tanstack/react-router";
import { TradePage, tradeHead, type TradePageData } from "@/components/TradePage";

const D: TradePageData = {
  slug: "personalliggare-malare",
  crumb: "Målare",
  badge: "För målerifirmor och målare",
  h1: "Personalliggare för målare",
  title: "Personalliggare för målare – enkel QR-incheckning | Byggliggaren",
  description:
    "Elektronisk personalliggare för målerifirmor. QR-incheckning i mobilen, flera projekt samtidigt och inget ID06-krav. 299 kr/mån per projekt exkl. moms.",
  ogTitle: "Personalliggare för målare och målerifirmor",
  lead:
    "Målare kommer ofta in i slutet av ett bygge eller rör sig mellan flera trapphus och fasader samma vecka. Då ska personalliggaren inte vara ett hinder. Med Byggliggaren skannar varje målare projektets QR-kod med mobilen och är incheckad på några sekunder – utan kort, kortläsare eller extra app.",
  sections: [
    {
      heading: "Omfattas målningsjobb av kravet?",
      paragraphs: [
        "Ja, när arbetet utförs på en byggarbetsplats där den totala byggkostnaden överstiger fyra prisbasbelopp – 236 800 kr exklusive moms år 2026. Målning räknas som byggverksamhet, oavsett om det gäller invändig målning, tapetsering, fasadmålning eller fönsterrenovering. Det är projektets totala kostnad som räknas, så även en kort målningsinsats i ett stort renoveringsprojekt kräver att du checkar in.",
        "Byggherren ansvarar för att liggaren finns och målerifirman ansvarar för att de egna målarna registreras. Saknas en liggare kan Skatteverket ta ut kontrollavgift på 12 500 kr och 2 500 kr per oregistrerad person.",
      ],
      bullets: [
        "Fasadmålning och fönsterrenovering åt bostadsrättsföreningar",
        "Invändig målning i nyproduktion och ombyggnad",
        "Målning i trapphus vid stambyte eller renovering",
        "Lokalanpassningar åt fastighetsägare",
      ],
    },
    {
      heading: "Flera arbetsplatser – full koll",
      paragraphs: [
        "En målerifirma kan ha lag på fem olika adresser samtidigt. I Byggliggaren får varje arbetsplats sin egen QR-kod och liggare. Du ser i realtid vilka målare som är på plats, kan exportera timmar per person och projekt och slippa samla in papperslistor i slutet av veckan. Incheckningen finns på över 25 språk, vilket underlättar när du har inhyrd personal.",
        "Priset är 299 kr per månad och aktivt projekt exklusive moms, med obegränsat antal personer. Ingen bindningstid och ingen hårdvara – avsluta projektet när jobbet är klart så sparas historiken i två år.",
      ],
    },
    {
      heading: "Visa liggaren vid kontroll",
      paragraphs: [
        "Vid Skatteverkets oanmälda kontrollbesök öppnar du kontrolläget i mobilen och visar vilka som är incheckade just nu. Du kan också exportera liggaren i Skatteverkets XML-format, som CSV eller PDF. Byggliggaren hjälper dig att möta Skatteverkets krav på elektronisk personalliggare.",
      ],
    },
  ],
  faqHeading: "Vanliga frågor från målare",
  faq: [
    { q: "Gäller personalliggare vid fasadmålning av en BRF?", a: "Ja, om den totala byggkostnaden överstiger fyra prisbasbelopp. Föreningen är då byggherre och ansvarar för att det finns en personalliggare, men kan överlåta ansvaret skriftligt till entreprenören." },
    { q: "Behöver varje målare ett ID06-kort?", a: "Nej. Skatteverket kräver namn, personnummer och arbetsgivare i en elektronisk liggare. Byggliggaren använder QR-kod i mobilen i stället för kort." },
    { q: "Vad händer om någon glömmer att checka ut?", a: "Du kan ställa in automatisk utcheckning vid en viss tid, och som administratör kan du rätta tider – alla ändringar loggas så som lagen kräver." },
    { q: "Kan jag se arbetade timmar per målare?", a: "Ja. Du kan se och exportera arbetade timmar per person och period, vilket underlättar lönehantering och fakturering." },
  ],
  closingHeading: "Kom igång som målerifirma",
  closingText: "Skapa projektet, sätt upp QR-koden på plats och låt målarna checka in. Klart på några minuter, utan bindningstid.",
};

export const Route = createFileRoute("/personalliggare-malare")({
  head: () => tradeHead(D),
  component: () => <TradePage d={D} />,
});
