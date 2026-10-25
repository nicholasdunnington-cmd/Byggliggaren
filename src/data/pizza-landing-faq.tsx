import type * as React from "react";

type PizzaFaq = { q: string; a: string; node?: React.ReactNode };

export const PIZZA_FAQ: PizzaFaq[] = [
  { q: "Måste en pizzeria ha personalliggare?", a: "Ja. Restauranger och pizzerior omfattas av kravet på personalliggare enligt skatteförfarandelagen. Alla som arbetar i verksamheten – ägare, anställda, extrapersonal och familjemedlemmar – ska registreras när de börjar och slutar sitt arbetspass." },
  { q: "Vad ska stå i personalliggaren på en pizzeria?", a: "Verksamhetens organisationsnummer, namn och personnummer för alla som arbetar samt tidpunkt när varje arbetspass börjar och slutar. Med Pizzaregistret registreras detta automatiskt när personalen checkar in och ut." },
  { q: "Vad händer om Skatteverket gör ett oanmält kontrollbesök?", a: "Skatteverket kan komma utan förvarning och jämföra personalliggaren med vilka som faktiskt är på plats. Saknas en korrekt personalliggare kan pizzerian få en kontrollavgift på 12 500 kr plus 2 500 kr per person som inte är registrerad. I Pizzaregistret visar du direkt vem som är incheckad och kan exportera liggaren." },
  { q: "Kan personalen checka in med egen mobil?", a: "Ja. Personalen skannar pizzerians QR-kod med mobilen och checkar in på några sekunder, utan att ladda ner någon app. Ni kan också ha en iPad eller dator vid disken där alla checkar in." },
  { q: "Fungerar personalliggaren för personal som inte pratar svenska?", a: "Ja. Incheckningen finns på 22 språk, så alla i köket och vid disken kan använda den utan problem." },
  { q: "Kan jag använda personalliggaren som underlag för lön?", a: "Ja. In- och utcheckningarna ger en tidrapport per anställd som du kan exportera och använda som underlag för lönen." },
  { q: "Hur mycket kostar elektronisk personalliggare för pizzeria?", a: "Första månaden är gratis. Därefter kostar det 299 kr/mån exkl. moms per pizzeria, med obegränsat antal anställda, app och webb ingår och ingen bindningstid." },
  { q: "Jag har flera pizzerior – hur fungerar det?", a: "Varje pizzeria läggs upp som en egen verksamhet med egen QR-kod. Du ser alla pizzerior i samma inloggning och kan visa varje enhet separat vid kontroll." },
  {
    q: "Vilket beställningssystem passar en pizzeria?",
    a: "Personalliggaren håller koll på vem som jobbar, men för att ta emot onlinebeställningar behöver pizzerian ett separat beställningssystem. Ett exempel är Saporio, som är byggt för pizzerior och låter gästerna beställa direkt från pizzerians egen webbplats utan provision till mellanhänder.",
    node: (
      <>
        Personalliggaren håller koll på vem som jobbar, men för att ta emot onlinebeställningar behöver pizzerian ett
        separat beställningssystem. Ett exempel är <a href="https://saporio.se/bestallningssystem-pizzeria/" className="underline text-primary">Saporio</a>,
        som är byggt för pizzerior och låter gästerna beställa direkt från pizzerians egen webbplats utan provision till
        mellanhänder.
      </>
    ),
  },
  { q: "Behöver jag köpa någon hårdvara?", a: "Nej. Det räcker med personalens mobiler eller en befintlig iPad, surfplatta eller dator. Ingen annan utrustning behövs." },
];

