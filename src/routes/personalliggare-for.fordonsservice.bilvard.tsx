import { createFileRoute } from "@tanstack/react-router";
import { IndustryPage, industryHead, type Faq } from "@/components/IndustryPage";
import heroImage from "@/assets/bransch-fordonsservice.jpg";

const FAQ: Faq[] = [
  {
    q: "Måste bilvård och rekond föra personalliggare?",
    a: "Ja, när verksamheten utgör underhåll av motordrivna fordon. Rekonditionering, invändig och utvändig bilvård, polering, lackskydd och biltvätt räknas till fordonsservice och omfattas av kravet på personalliggare.",
  },
  {
    q: "Vi hyr in ett rekondbolag i vår verkstadslokal – vem ansvarar?",
    a: "Varje näringsidkare ansvarar för sin egen personalliggare. Driver rekondbolaget egen verksamhet i lokalen ska de föra sin egen liggare, och du din. I Byggliggaren kan flera bolag checka in på samma arbetsställe men redovisas separat.",
  },
  {
    q: "Gäller kravet en automattvätt utan personal?",
    a: "Kravet handlar om personer som är verksamma i lokalen. En obemannad automattvätt har ingen personal att registrera, men så snart tvätthallen bemannas med personal för förtvätt, avtorkning eller rekond gäller liggaren.",
  },
  {
    q: "Vi har mycket ungdomar och timanställda – räknas de?",
    a: "Ja. Timanställda, praktikanter, feriearbetare och inhyrd personal ska registreras i liggaren för de tider de är verksamma i lokalen.",
  },
  {
    q: "Vad kostar en brist vid kontroll?",
    a: "Kontrollavgiften är 12 500 kr per kontrolltillfälle plus 2 500 kr för varje person som arbetar i lokalen utan att finnas dokumenterad i liggaren.",
  },
  {
    q: "Hur kommer vi igång?",
    a: "Skapa konto, lägg upp tvätt- eller rekondhallen som arbetsställe och skriv ut QR-koden. Personalen skannar med mobilen. 299 kr per månad exkl. moms utan bindningstid.",
  },
];

export const Route = createFileRoute("/personalliggare-for/fordonsservice/bilvard")({
  head: () =>
    industryHead({
      slug: "fordonsservice/bilvard",
      title: "Personalliggare för bilvård och rekond | Byggliggaren",
      description:
        "Personalliggare bilvård: digital incheckning för rekond, biltvätt och lackskydd med timanställda och inhyrda bolag. Möter Skatteverkets krav. 299 kr/mån exkl. moms.",
      ogTitle: "Personalliggare för bilvård och rekond – enkelt och lagenligt",
      crumbLabel: "Bilvård och rekond",
      parentCrumb: { label: "Fordonsservice", slug: "fordonsservice" },
      faq: FAQ,
    }),
  component: BilvardPage,
});

function BilvardPage() {
  return (
    <IndustryPage
      industry="bilvård"
      h1="Personalliggare för bilvård och rekond — enkelt och lagenligt"
      lead="Byggliggaren ger tvätt- och rekondhallen en digital personalliggare: QR-kod på väggen, incheckning med mobilen och separat redovisning när flera bolag arbetar i samma lokal."
      crumbLabel="Bilvård och rekond"
      parentCrumb={{ label: "Fordonsservice", to: "/personalliggare-for/fordonsservice" }}
      badge="För rekond, biltvätt, polering och lackskydd"
      image={{
        src: heroImage,
        alt: "Personal inom bilvård checkar in i personalliggare med mobilen i rekondhall",
      }}
      intro="Bilvård har hög personalomsättning, många timanställda och ofta inhyrda bolag i samma hall. Det är precis den bild Skatteverket vill kunna följa i liggaren."
      pain={{
        heading: "Många personer, korta pass, otydligt ansvar",
        paragraphs: [
          "I rekond och biltvätt kommer personal in för enstaka pass, arbetar några timmar och byts ut. En pappersliggare hinner aldrig bli aktuell, och den som fyller i den i efterhand skapar just den avvikelse kontrollanten letar efter.",
          "Ofta arbetar flera bolag i samma hall: verkstaden äger lokalen, ett rekondbolag hyr in sig och en polerare kommer in för enskilda jobb. Varje bolag ska ha sin egen liggare – utan system blir gränsen otydlig.",
          "Vid en oanmäld kontroll räknar Skatteverket personer på golvet och jämför med liggaren. Skillnaden kostar 2 500 kr per person, utöver grundavgiften.",
        ],
      }}
      rules={{
        heading: "Regelverk — vad gäller för bilvård",
        paragraphs: [
          "Bilvård och rekonditionering ingår i fordonsservice, som blev en personalliggarbransch den 1 juli 2018. Kravet gäller underhåll av motordrivna fordon enligt lagen (2001:559) om vägtrafikdefinitioner – tvätt, rekond, polering och lackskydd ingår.",
          "Liggaren förs per verksamhetslokal, ska kunna visas på plats vid kontroll och uppgifterna sparas i två år. Varje näringsidkare i lokalen ansvarar för sin egen personal.",
        ],
        bullets: [
          "Gäller rekond, biltvätt, polering, lackskydd och invändig bilvård",
          "Timanställda, praktikanter och feriearbetare ska registreras",
          "Varje bolag i lokalen för sin egen liggare",
          "Egen liggare per verksamhetslokal – tvätthall och rekondhall kan vara skilda arbetsställen",
          "Undantag: enskild näringsverksamhet med bara dig eller närstående verksamma",
          "Kontrollavgift 12 500 kr plus 2 500 kr per oregistrerad person",
        ],
      }}
      how={{
        heading: "Så fungerar Byggliggaren i bilvården",
        items: [
          {
            title: "Flera bolag, samma hall",
            text: "Varje bolags personal redovisas separat i liggaren men checkar in på samma arbetsställe – kontrollanten ser tydligt vem som hör till vem.",
          },
          {
            title: "Incheckning på sekunder",
            text: "Ny personal skannar QR-koden med sin egen mobil och är registrerad direkt, utan förberedelser.",
          },
          {
            title: "Automatisk utcheckning",
            text: "Ställ in en tid när hallen stänger så att glömda utcheckningar inte gör liggaren felaktig.",
          },
          {
            title: "Historik i två år",
            text: "Alla in- och utcheckningar sparas och kan exporteras när Skatteverket vill se en period bakåt.",
          },
        ],
      }}
      faqHeading="Vanliga frågor om personalliggare i bilvård"
      faq={FAQ}
      closing={{
        heading: "Sätt upp personalliggaren i tvätt- och rekondhallen",
        text: "Lägg upp arbetsstället, skriv ut QR-koden och sätt upp den vid ingången. 299 kr/mån exkl. moms, utan bindningstid.",
      }}
      related={[
        { to: "/personalliggare-for/fordonsservice", label: "Personalliggare för fordonsservice" },
        { to: "/personalliggare-for/fordonsservice/dackverkstad", label: "Däckverkstad" },
        { to: "/personalliggare-for/fordonsservice/plat-och-lackverkstad", label: "Plåt- och lackverkstad" },
        { to: "/pris", label: "Pris" },
      ]}
    />
  );
}
