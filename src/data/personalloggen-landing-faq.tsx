import type * as React from "react";

type LoggenFaq = { q: string; a: string; node?: React.ReactNode };

export const LOGGEN_FAQ: LoggenFaq[] = [
  { q: "Måste ett café eller en restaurang ha personalliggare?", a: "Restauranger och caféer omfattas normalt av kravet på personalliggare, men det finns undantag. De personer som är verksamma och omfattas av reglerna ska registreras när arbetspasset börjar och slutar. Kontrollera vad som gäller för ditt företag hos Skatteverket." },
  { q: "Vad ingår i restaurangboken.se?", a: "Schemaläggning med veckovy, tiduppföljning per anställd, en elektronisk personalliggare som möter Skatteverkets krav och egenkontroll för livsmedel med temperaturlogg. Personalen checkar in med QR-kod, och du ser både schema och närvaro i samma vy." },
  { q: "Ingår egenkontroll för livsmedel?", a: "Ja. Personalen fyller i temperaturer och rutiner i mobilen och signerar med ett klick. Avvikelser sparas med åtgärd, och månadens underlag finns som rapport vid inspektion. Egenkontrollen ingår i priset och kan stängas av om ni inte vill använda den." },
  { q: "Vad händer om Skatteverket gör ett oanmält kontrollbesök?", a: "Skatteverket kan komma utan förvarning och jämföra personalliggaren med vilka som faktiskt är på plats. Saknas en korrekt personalliggare kan verksamheten få en kontrollavgift. I restaurangboken.se visar du direkt vem som är incheckad och kan exportera liggaren." },
  { q: "Hur stor är kontrollavgiften om personalliggaren brister?", a: "Enligt Skatteverket är kontrollavgiften 12 500 kronor per kontrolltillfälle, plus 2 500 kronor för varje verksam person som inte har registrerats korrekt. Kontrollera aktuella belopp hos Skatteverket." },
  { q: "Ska extrapersonal och provjobbare stå i personalliggaren?", a: "Ja, normalt. Reglerna gäller alla som är verksamma i restaurangen, även extrapersonal, inhyrda och personer som provjobbar eller gör praktik utan lön. Lägg upp dem innan passet börjar så att de kan checka in med QR-koden." },
  { q: "Fungerar restaurangboken.se som stämpelklocka?", a: "Ja. restaurangboken.se är en digital stämpelklocka: personalen stämplar in och ut med QR-kod i mobilen eller på en iPad vid disken. Varje instämpling registreras samtidigt i personalliggaren och jämförs med schemat, så du får arbetad tid per anställd utan separat stämpelklocka." },
  { q: "Hur fungerar schemaläggningen?", a: "Du lägger in personalens pass i en tydlig veckovy. Personalen ser sitt schema i mobilen, och när passet börjar checkar de in med QR-kod. Du kan enkelt jämföra schemalagd tid med faktiskt arbetad tid." },
  { q: "Kan personalen checka in med egen mobil?", a: "Ja. Personalen skannar verksamhetens QR-kod med mobilen och checkar in på några sekunder, utan att ladda ner någon app. Ni kan också ha en iPad eller dator vid disken där alla checkar in." },
  { q: "Fungerar tjänsten för personal som inte pratar svenska?", a: "Ja. Incheckningen finns på 22 språk, så alla i köket och vid disken kan använda den utan problem." },
  { q: "Kan jag använda tiduppföljningen som underlag för lön?", a: "Ja. Schemat och in- och utcheckningarna ger en tidrapport per anställd som du kan exportera och använda som underlag för lönen." },
  { q: "Jag har flera caféer eller restauranger – hur fungerar det?", a: "I priset ingår upp till tre verksamhetsställen i samma abonnemang. Varje ställe får egen personalliggare, eget schema och egen QR-kod. Du ser alla i samma inloggning och kan visa varje ställe separat vid kontroll. Har du fler än tre startar du ett nytt abonnemang." },
  { q: "Behöver jag köpa någon hårdvara?", a: "Nej. Det räcker med personalens mobiler eller en befintlig iPad, surfplatta eller dator. Inga speciella terminaler behövs." },
];

