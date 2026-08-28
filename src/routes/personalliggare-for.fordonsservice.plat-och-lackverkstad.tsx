import { createFileRoute } from "@tanstack/react-router";
import { IndustryPage, industryHead, type Faq } from "@/components/IndustryPage";
import heroImage from "@/assets/bransch-fordonsservice.jpg";

const FAQ: Faq[] = [
  {
    q: "Måste en plåt- eller lackverkstad föra personalliggare?",
    a: "Ja. Plåtarbeten, riktning, lackering och bilglasarbeten räknas som fordonsservice och omfattas av kravet på personalliggare sedan den 1 juli 2018.",
  },
  {
    q: "Vi har plåthall, lackbox och förberedelse – behövs flera liggare?",
    a: "Liggaren förs per verksamhetslokal. Ligger plåt och lack i samma lokal räcker en liggare, men är de skilda arbetsställen eller separata lokaler bör de ha varsin. I Byggliggaren lägger du upp varje arbetsställe med egen QR-kod.",
  },
  {
    q: "En inhyrd lackerare kommer in för enstaka jobb – vem registrerar?",
    a: "Driver lackeraren egen näringsverksamhet ansvarar hon för sin egen liggare. Är hon inhyrd och arbetar i din verksamhet ska hon finnas i din liggare. Byggliggaren visar incheckade personer per bolag så att gränsen blir tydlig vid kontroll.",
  },
  {
    q: "Kan personalen checka in med skyddsutrustning på?",
    a: "Ja. Incheckningen sker med den egna mobilen på några sekunder innan man går in i lackboxen, eller via en platta i omklädningsrummet om det passar arbetsflödet bättre.",
  },
  {
    q: "Vad händer vid en oanmäld kontroll?",
    a: "Skatteverket vill se liggaren direkt på plats. Saknas personer som är verksamma i verkstaden tas kontrollavgift ut: 12 500 kr per kontroll plus 2 500 kr per oregistrerad person.",
  },
  {
    q: "Hur kommer verkstaden igång?",
    a: "Skapa konto, lägg upp plåt- respektive lackhallen som arbetsställe och skriv ut QR-koden. 299 kr per månad exkl. moms utan bindningstid.",
  },
];

export const Route = createFileRoute("/personalliggare-for/fordonsservice/plat-och-lackverkstad")({
  head: () =>
    industryHead({
      slug: "fordonsservice/plat-och-lackverkstad",
      title: "Personalliggare för plåt- och lackverkstad | Byggliggaren",
      description:
        "Personalliggare plåtverkstad och lackverkstad: digital incheckning per arbetsställe för plåtslagare, lackerare och inhyrda. Möter Skatteverkets krav. 299 kr/mån exkl. moms.",
      ogTitle: "Personalliggare för plåt- och lackverkstad – enkelt och lagenligt",
      crumbLabel: "Plåt- och lackverkstad",
      parentCrumb: { label: "Fordonsservice", slug: "fordonsservice" },
      faq: FAQ,
    }),
  component: PlatLackPage,
});

function PlatLackPage() {
  return (
    <IndustryPage
      industry="plåt- och lackverkstad"
      h1="Personalliggare för plåt- och lackverkstad — enkelt och lagenligt"
      lead="Byggliggaren ger skadeverkstaden en digital personalliggare med separata arbetsställen för plåt, förberedelse och lackbox – och incheckning som tar några sekunder."
      crumbLabel="Plåt- och lackverkstad"
      parentCrumb={{ label: "Fordonsservice", to: "/personalliggare-for/fordonsservice" }}
      badge="För plåtverkstad, lackering, riktning och bilglas"
      image={{
        src: heroImage,
        alt: "Lackerare och plåtslagare checkar in i personalliggare i skadeverkstad",
      }}
      intro="Skadeverkstäder arbetar i flera utrymmen med olika bolag inne samtidigt: plåtslagare, förberedare, lackerare och glastekniker. Liggaren måste visa vem som är var."
      pain={{
        heading: "Flera hallar, flera bolag, samma kontroll",
        paragraphs: [
          "En skadeverkstad är sällan ett enda rum. Plåtarbetet, förberedelsen och lackboxen ligger i olika delar av anläggningen, och personalen rör sig mellan dem under dagen. En pappersliggare vid entrén säger inget om var arbetet faktiskt utförs.",
          "Underleverantörer är vanliga: en inhyrd lackerare, en glastekniker eller en riktare som kommer in för ett enskilt jobb. Vem som ska stå i vilken liggare blir otydligt utan ett system som skiljer bolagen.",
          "Skatteverket kontrollerar fordonsservicebranschen oanmält och på plats. Kan liggaren inte visas direkt, eller saknas personer som står i lackboxen, tas kontrollavgift ut.",
        ],
      }}
      rules={{
        heading: "Regelverk — vad gäller för plåt och lack",
        paragraphs: [
          "Plåtarbeten, riktning, lackering och glasarbeten på motordrivna fordon ingår i fordonsservice, som blev en personalliggarbransch den 1 juli 2018. Kravet följer lagen (2001:559) om vägtrafikdefinitioner för vilka fordon som omfattas.",
          "Verksamhetsansvarig är den som bedriver näringsverksamheten i lokalen. Liggaren ska finnas tillgänglig i lokalen där arbetet utförs, föras löpande och sparas i två år.",
        ],
        bullets: [
          "Gäller plåtarbeten, riktning, lackering, spackling och bilglasarbeten",
          "Egen liggare per verksamhetslokal – plåthall och lackbox kan vara skilda arbetsställen",
          "Inhyrda lackerare, riktare och glastekniker ska registreras",
          "Flera bolag i samma lokal ansvarar var för sin egen personal",
          "Undantag: enskild näringsverksamhet med bara dig eller närstående verksamma",
          "Kontrollavgift 12 500 kr plus 2 500 kr per oregistrerad person",
        ],
      }}
      how={{
        heading: "Så fungerar Byggliggaren i skadeverkstaden",
        items: [
          {
            title: "Arbetsställe per hall",
            text: "Plåthall, förberedelse och lackbox kan läggas upp separat med egen QR-kod, så liggaren visar var arbetet utförs.",
          },
          {
            title: "Bolag hålls åtskilda",
            text: "Inhyrda och underleverantörer redovisas per bolag i samma vy – tydligt för både dig och kontrollanten.",
          },
          {
            title: "Snabb incheckning",
            text: "Skanna QR-koden med mobilen innan skyddsutrustningen är på, eller använd en platta i omklädningsrummet.",
          },
          {
            title: "Export vid kontroll",
            text: "Visa incheckade i realtid och exportera historiken för den period Skatteverket vill granska.",
          },
        ],
      }}
      faqHeading="Vanliga frågor om personalliggare i plåt- och lackverkstad"
      faq={FAQ}
      closing={{
        heading: "Sätt upp skadeverkstadens personalliggare",
        text: "Lägg upp arbetsställena, skriv ut QR-koderna och sätt upp dem vid respektive hall. 299 kr/mån exkl. moms, utan bindningstid.",
      }}
      related={[
        { to: "/personalliggare-for/fordonsservice", label: "Personalliggare för fordonsservice" },
        { to: "/personalliggare-for/fordonsservice/fordonsverkstad", label: "Fordonsverkstad" },
        { to: "/personalliggare-for/fordonsservice/bilvard", label: "Bilvård och rekond" },
        { to: "/pris", label: "Pris" },
      ]}
    />
  );
}
