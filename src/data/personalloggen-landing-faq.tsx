import type * as React from "react";

type LoggenFaq = { q: string; a: string; node?: React.ReactNode };

export const LOGGEN_FAQ: LoggenFaq[] = [
  { q: "Måste ett café eller en restaurang ha personalliggare?", a: "Restauranger och caféer omfattas normalt av kravet på personalliggare, men det finns undantag. De personer som är verksamma och omfattas av reglerna ska registreras när arbetspasset börjar och slutar. Kontrollera vad som gäller för ditt företag hos Skatteverket." },
  { q: "Vad ingår i restaurangboken.se?", a: "Schemaläggning med veckovy, tiduppföljning per anställd och en elektronisk personalliggare som möter Skatteverkets krav. Personalen checkar in med QR-kod, och du ser både schema och närvaro i samma vy." },
  { q: "Vad händer om Skatteverket gör ett oanmält kontrollbesök?", a: "Skatteverket kan komma utan förvarning och jämföra personalliggaren med vilka som faktiskt är på plats. Saknas en korrekt personalliggare kan verksamheten få en kontrollavgift. I restaurangboken.se visar du direkt vem som är incheckad och kan exportera liggaren." },
  { q: "Fungerar restaurangboken.se som stämpelklocka?", a: "Ja. restaurangboken.se är en digital stämpelklocka: personalen stämplar in och ut med QR-kod i mobilen eller på en iPad vid disken. Varje instämpling registreras samtidigt i personalliggaren och jämförs med schemat, så du får arbetad tid per anställd utan separat stämpelklocka." },
  { q: "Hur fungerar schemaläggningen?", a: "Du lägger in personalens pass i en tydlig veckovy. Personalen ser sitt schema i mobilen, och när passet börjar checkar de in med QR-kod. Du kan enkelt jämföra schemalagd tid med faktiskt arbetad tid." },
  { q: "Kan personalen checka in med egen mobil?", a: "Ja. Personalen skannar verksamhetens QR-kod med mobilen och checkar in på några sekunder, utan att ladda ner någon app. Ni kan också ha en iPad eller dator vid disken där alla checkar in." },
  { q: "Fungerar tjänsten för personal som inte pratar svenska?", a: "Ja. Incheckningen finns på 22 språk, så alla i köket och vid disken kan använda den utan problem." },
  { q: "Kan jag använda tiduppföljningen som underlag för lön?", a: "Ja. Schemat och in- och utcheckningarna ger en tidrapport per anställd som du kan exportera och använda som underlag för lönen." },
  { q: "Jag har flera caféer eller restauranger – hur fungerar det?", a: "Varje enhet läggs upp som en egen verksamhet med eget schema och egen QR-kod. Du ser alla enheter i samma inloggning och kan visa varje enhet separat vid kontroll." },
  { q: "Behöver jag köpa någon hårdvara?", a: "Nej. Det räcker med personalens mobiler eller en befintlig iPad, surfplatta eller dator. Inga speciella terminaler behövs." },
];

