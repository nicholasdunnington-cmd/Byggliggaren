import { createFileRoute } from "@tanstack/react-router";
import { IndustryPage, industryHead, type Faq } from "@/components/IndustryPage";
import heroImage from "@/assets/bransch-fordonsservice.jpg";

const FAQ: Faq[] = [
  {
    q: "Måste en fordonsverkstad föra personalliggare?",
    a: "Ja. Reparation och underhåll av motordrivna fordon är en personalliggarbransch sedan den 1 juli 2018. Det gäller den klassiska bilverkstaden såväl som specialiserade verkstäder för lastbil, släp, husbil, MC och maskiner.",
  },
  {
    q: "Vilka i verkstaden ska stå i liggaren?",
    a: "Alla som är verksamma i lokalen: mekaniker, lärlingar, servicetekniker, reservdelspersonal som arbetar i verkstadsdelen, inhyrd personal och tillfälligt inkallad hjälp. Även du som ägare ska registreras om du arbetar i verkstaden och har anställda.",
  },
  {
    q: "Räknas kontoret och reservdelsdisken in?",
    a: "Liggaren ska föras för dem som är verksamma i verksamhetslokalen där fordonsservicen utförs. Ren administration i ett separat kontorsrum omfattas normalt inte, men gränsen är svår att dra i praktiken – därför är det tryggast att låta alla som rör sig i verkstadsdelen checka in.",
  },
  {
    q: "Hur snabbt måste liggaren kunna visas vid kontroll?",
    a: "Direkt. Skatteverket kommer oanmält och vill se liggaren på plats i verkstaden. Med Byggliggaren öppnar du realtidsvyn i mobilen och visar vilka som är incheckade just nu, samt historiken bakåt.",
  },
  {
    q: "Vad kostar det att missa?",
    a: "Kontrollavgiften är 12 500 kr per kontrolltillfälle plus 2 500 kr för varje person som är verksam i verkstaden utan att vara dokumenterad i liggaren.",
  },
  {
    q: "Hur kommer verkstaden igång?",
    a: "Skapa konto, lägg upp verkstaden som arbetsställe och skriv ut QR-koden. Mekanikerna skannar med sin egen mobil vid porten – inga kort, ingen terminal. 299 kr per månad exkl. moms utan bindningstid.",
  },
];

export const Route = createFileRoute("/personalliggare-for/fordonsservice/fordonsverkstad")({
  head: () =>
    industryHead({
      slug: "fordonsservice/fordonsverkstad",
      title: "Personalliggare för fordonsverkstad | Byggliggaren",
      description:
        "Personalliggare fordonsverkstad: digital incheckning med QR-kod för bilverkstad och mekaniker. Möter Skatteverkets krav. 299 kr/mån exkl. moms.",
      ogTitle: "Personalliggare för fordonsverkstad – enkelt och lagenligt",
      crumbLabel: "Fordonsverkstad",
      parentCrumb: { label: "Fordonsservice", slug: "fordonsservice" },
      faq: FAQ,
    }),
  component: FordonsverkstadPage,
});

function FordonsverkstadPage() {
  return (
    <IndustryPage
      industry="fordonsverkstad"
      h1="Personalliggare för fordonsverkstad — enkelt och lagenligt"
      lead="Byggliggaren är byggt för verkstadsmiljö: QR-kod vid porten, incheckning på några sekunder med mobilen och en realtidsvy du kan visa direkt när Skatteverket står i dörren."
      crumbLabel="Fordonsverkstad"
      parentCrumb={{ label: "Fordonsservice", to: "/personalliggare-for/fordonsservice" }}
      badge="För bilverkstad, lastbilsverkstad och serviceverkstad"
      image={{
        src: heroImage,
        alt: "Mekaniker i fordonsverkstad checkar in i personalliggare med QR-kod",
      }}
      intro="Verkstaden har rörlig bemanning: lärlingar, servicetekniker, inhyrda mekaniker och tillfällig hjälp när jobben trängs. Personalliggaren måste följa den verkligheten – inte tvärtom."
      pain={{
        heading: "Varför pappersliggaren inte håller i en verkstad",
        paragraphs: [
          "En verkstadsdag är full av avbrott. Mekanikern kommer in tidigt, kör en provkörning, hämtar delar och är tillbaka igen. En pärm vid porten fylls i slarvigt eller i efterhand, och när kontrollanten kommer stämmer den inte med vilka som står vid lyftarna.",
          "Lärlingar och inhyrda är den vanligaste orsaken till kontrollavgift. Personen är inne bara några timmar, hinner aldrig fyllas in i liggaren – men är fullt synlig i hallen när Skatteverket räknar huvuden.",
          "Många verkstäder har dessutom verkstad, tvätthall och däckförvaring i olika utrymmen. Utan tydliga arbetsställen blir det oklart var incheckningen ska ske.",
        ],
      }}
      rules={{
        heading: "Regelverk — vad gäller för en fordonsverkstad",
        paragraphs: [
          "Fordonsservice blev en personalliggarbransch den 1 juli 2018. Kravet gäller reparation och underhåll av motordrivna fordon enligt lagen (2001:559) om vägtrafikdefinitioner – alltså bil, lastbil, buss, släp, husbil, MC och moped.",
          "Den som bedriver näringsverksamheten i lokalen ansvarar för liggaren. Bedriver flera bolag verksamhet i samma verkstad ansvarar varje bolag för sin egen personal. Uppgifterna ska finnas tillgängliga i lokalen och sparas i två år.",
        ],
        bullets: [
          "Gäller reparation och underhåll av motordrivna fordon",
          "Registrering direkt när arbetet börjar och slutar – inte i efterhand",
          "Egen liggare per verksamhetslokal / arbetsställe",
          "Lärlingar, inhyrda och tillfällig personal ska registreras",
          "Undantag: enskild näringsverksamhet med bara dig eller närstående verksamma",
          "Kontrollavgift 12 500 kr plus 2 500 kr per oregistrerad person",
        ],
      }}
      how={{
        heading: "Så fungerar Byggliggaren i fordonsverkstaden",
        items: [
          {
            title: "QR-kod vid verkstadsporten",
            text: "Skriv ut koden i A4 och sätt upp den där mekanikerna kommer in. Incheckningen tar några sekunder med den egna mobilen.",
          },
          {
            title: "Fungerar med oljiga händer",
            text: "Sätt upp en billig platta i omklädningsrummet om skanning i mobilen inte passar – samma liggare, samma arbetsställe.",
          },
          {
            title: "Automatisk utcheckning",
            text: "Ställ in en tid när verkstadsdagen stängs, så att glömda utcheckningar inte gör liggaren felaktig.",
          },
          {
            title: "Visa liggaren direkt",
            text: "Vid kontroll visar du incheckade personer per bolag i mobilen och exporterar historiken om kontrollanten vill ha den.",
          },
        ],
      }}
      faqHeading="Vanliga frågor om personalliggare i fordonsverkstad"
      faq={FAQ}
      closing={{
        heading: "Sätt upp verkstadens personalliggare idag",
        text: "Lägg upp verkstaden som arbetsställe, skriv ut QR-koden och sätt upp den vid porten. 299 kr/mån exkl. moms, utan bindningstid.",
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
