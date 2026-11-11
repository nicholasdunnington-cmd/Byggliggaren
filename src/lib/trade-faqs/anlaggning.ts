// Shared by the route head (FAQ JSON-LD) and page body; kept outside the route file
// so route code-splitting never has to share it between chunks.
export const FAQ = [
  {
    q: "Hur fungerar personalliggare på ett utspritt vägbygge?",
    a: "Det finns ingen entré att sätta skylten vid, så incheckningen måste följa med personalen. I Byggliggaren checkar man in i mobilen – antingen genom att skanna QR-koden som sitter i etableringsboden eller i maskinen, eller via en länk med GPS-kontroll som bekräftar att personen faktiskt är inom arbetsområdet.",
  },
  {
    q: "Krävs personalliggare för markarbeten under fyra prisbasbelopp?",
    a: "Nej. Understiger den totala byggkostnaden fyra prisbasbelopp (236 800 kr år 2026) krävs normalt ingen personalliggare. Räkna dock på hela projektet, inte bara din del: schakt, ledningsarbete, återställning och asfaltering tillsammans passerar gränsen snabbt.",
  },
  {
    q: "Räknas anläggning och markentreprenad som byggverksamhet?",
    a: "Ja. Skatteverkets regler om personalliggare i byggbranschen omfattar byggverksamhet i vid mening – väg- och markarbeten, ledningsdragning, VA, grundläggning och rivning, inte bara husbyggnation.",
  },
  {
    q: "Hur hanterar vi maskinförare som bara är på plats en dag?",
    a: "Maskinföraren skannar QR-koden eller öppnar incheckningslänken, anger namn, personnummer och arbetsgivare och är registrerad i liggaren. Ingen förberedelse, inga kort och ingen app. Är hen kvar över natten kan automatisk utcheckning vid en bestämd tid slå av registreringen.",
  },
  {
    q: "Kan flera underentreprenörer använda samma liggare?",
    a: "Ja, och det är precis vad lagen förutsätter: en gemensam liggare per byggarbetsplats där varje arbetsgivare registrerar sin egen personal. Obegränsat antal företag och personer ingår i priset på 299 kr/mån exkl. moms per aktivt projekt.",
  },
  {
    q: "Vad gör vi om arbetsområdet flyttar sig längs sträckan?",
    a: "Så länge det är samma byggprojekt och samma byggarbetsplats behåller du samma liggare även när etableringen flyttas. QR-koden kan skrivas ut i flera exemplar och sättas upp där personalen faktiskt passerar – i bod, grind eller maskin.",
  },
];
