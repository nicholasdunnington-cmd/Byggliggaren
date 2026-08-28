import { createFileRoute } from "@tanstack/react-router";
import { IndustryPage, industryHead, type Faq } from "@/components/IndustryPage";
import heroImage from "@/assets/bransch-fordonsservice.jpg";

const FAQ: Faq[] = [
  {
    q: "Måste en bilverkstad föra personalliggare?",
    a: "Ja. Fordonsserviceverksamhet omfattas av kravet på personalliggare sedan reglerna utökades 2018. Det gäller reparation och underhåll av motorfordon: bilverkstad, däckverkstad, däckhotell, rekond, bilglas, lackering, plåtarbeten, tvätt och hjulskifte.",
  },

  {
    q: "Vilka undantag finns för fordonsservice?",
    a: "Enskild näringsverksamhet där bara du själv arbetar är undantagen, liksom verksamhet där enbart du och dina närstående är verksamma. Så snart du har en anställd mekaniker, en lärling eller inhyrd personal i verkstaden gäller kravet. Ren fordonsförsäljning utan serviceverkstad omfattas inte av branschkravet.",
  },
  {
    q: "Räknas säsongsanställda och underentreprenörer?",
    a: "Ja. Under däckbytessäsongen tar många verkstäder in extra personal, och ibland anlitas underentreprenörer för rekond, glasbyte eller lackering i den egna lokalen. Alla som är verksamma i verkstadslokalen ska finnas i en personalliggare – den som driver egen verksamhet i lokalen ansvarar för sin egen liggare.",
  },
  {
    q: "Vi har flera portar och en separat däckhall – räcker en liggare?",
    a: "Liggaren ska föras per verksamhetslokal. Är däckhallen en egen lokal eller ett eget arbetsställe behöver den en egen liggare. I Byggliggaren lägger du upp varje arbetsställe för sig med egen QR-kod, så mekanikern checkar in där arbetet faktiskt utförs.",
  },
  {
    q: "Vad händer vid en kontroll och hur höga är kontrollavgifterna?",
    a: "Skatteverket kommer oanmält och vill se liggaren i verkstaden direkt. Saknas den, eller stämmer den inte med vilka som står vid lyftarna, kan kontrollavgift tas ut: 12 500 kr per kontroll plus 2 500 kr för varje person som är verksam men inte dokumenterad i liggaren.",
  },
  {
    q: "Hur kommer jag igång med Byggliggaren för verkstaden?",
    a: "Skapa ett konto, lägg upp verkstaden som arbetsställe och skriv ut QR-koden. Sätt upp den vid verkstadsporten eller i omklädningsrummet – mekanikerna skannar med mobilen, även med handskarna på fungerar det på en platta. 299 kr per månad exkl. moms utan bindningstid.",
  },
];

export const Route = createFileRoute("/personalliggare-for/fordonsservice/")({
  head: () =>
    industryHead({
      slug: "fordonsservice",
      title: "Personalliggare för fordonsservice | Byggliggaren",
      description:
        "Personalliggare fordonsservice: digital incheckning för bilverkstad, däckhotell och rekond. Möter Skatteverkets krav. 299 kr/mån exkl. moms.",
      ogTitle: "Personalliggare för fordonsservice – enkelt och lagenligt",
      crumbLabel: "Fordonsservice",
      faq: FAQ,
    }),
  component: FordonsservicePage,
});

function FordonsservicePage() {
  return (
    <IndustryPage
      industry="fordonsservice"
      crumbLabel="Fordonsservice"
      badge="För bilverkstad, däckhotell, rekond och lackering"
      image={{
        src: heroImage,
        alt: "Mekaniker i verkstad för fordonsservice checkar in i personalliggare med mobilen",
      }}
      intro="Byggliggaren ger verkstaden en digital personalliggare som fungerar i verkstadsmiljö: QR-kod vid porten, incheckning med mobilen på några sekunder och en realtidsvy du kan visa direkt när Skatteverket kommer oanmält."
      pain={{
        heading: "Verkstadens verklighet: säsongstoppar och inhyrda mekaniker",
        paragraphs: [
          "Fordonsservice är en säsongsbransch. Under däckbytesveckorna vår och höst dubblas bemanningen med extrapersonal, lärlingar och inhyrda mekaniker, och samma personer kanske bara arbetar några dagar. Det är precis då pappersliggaren slutar följa verkligheten.",
          "Många verkstäder anlitar dessutom underentreprenörer i den egna lokalen: rekondbolag, bilglastekniker eller en lackerare som kommer in för ett jobb. Flera bolag rör sig i samma hall, och ansvaret för vem som ska stå i vilken liggare blir otydligt om det inte finns ett system som håller reda på det.",
          "Skatteverkets kontroller i fordonsservicebranschen sker på plats och utan förvarning. Kan liggaren inte visas eller saknas personer som står vid lyftarna, tas kontrollavgift ut direkt – oavsett hur ordnad löneadministrationen är i övrigt.",
        ],
      }}
      rules={{
        heading: "Regelverk — vad gäller för just fordonsservice",
        paragraphs: [
          "Fordonsserviceverksamhet blev en personalliggarbransch när reglerna utökades den 1 juli 2018. Kravet omfattar reparation och underhåll av motorfordon – bilverkstad, däckverkstad och däckhotell, rekonditionering, bilglas, lackering, plåtarbeten, tvätt och hjulskifte. Som fordonsservice räknas underhåll och reparationer av motordrivna fordon som avses i lagen (2001:559) om vägtrafikdefinitioner. Rena bilhandelsföretag utan serviceverksamhet omfattas inte enbart genom försäljningen.",

          "Verksamhetsansvarig är den som bedriver näringsverksamheten i lokalen. Bedriver flera bolag verksamhet i samma verkstad ansvarar varje bolag för sin egen personal. Liggaren ska finnas tillgänglig i lokalen där arbetet utförs och uppgifterna sparas i två år.",
        ],
        bullets: [
          "Gäller reparation och underhåll av motorfordon, inklusive bilverkstad, däckservice, lackering, plåtarbeten, glasarbeten, tvätt och rekond",

          "Egen liggare per verksamhetslokal – däckhall och verkstad kan vara skilda arbetsställen",
          "Säsongspersonal, lärlingar och inhyrda ska registreras",
          "Undantag: enskild näringsverksamhet med bara dig eller närstående verksamma",
          "Kontrollavgift 12 500 kr plus 2 500 kr per oregistrerad person",
        ],
      }}
      how={{
        heading: "Så fungerar Byggliggaren för fordonsservice",
        items: [
          {
            title: "QR-kod vid verkstadsporten",
            text: "Skriv ut koden och sätt upp den där mekanikerna kommer in. Incheckning tar några sekunder med den egna mobilen – inga kort och ingen terminal att montera.",
          },
          {
            title: "Flera arbetsställen",
            text: "Verkstad, däckhall och rekondhall kan läggas upp som separata arbetsställen med egen QR-kod, så liggaren speglar var arbetet faktiskt utförs.",
          },
          {
            title: "Realtidsrapport vid kontroll",
            text: "Visa direkt i mobilen vilka som är incheckade, per bolag. Kontrollanten kan jämföra mot hallen utan att du behöver leta i pärmar.",
          },
          {
            title: "Automatisk utcheckning",
            text: "Ställ in en tid när dagen stängs så att glömda utcheckningar efter ett långt säsongspass inte gör liggaren felaktig.",
          },
        ],
      }}
      faqHeading="Vanliga frågor om personalliggare i fordonsservice"
      faq={FAQ}
      closing={{
        heading: "Sätt upp verkstadens personalliggare inför säsongen",
        text: "Lägg upp arbetsstället, skriv ut QR-koden och sätt upp den vid porten. 299 kr/mån exkl. moms, utan bindningstid.",
      }}
      related={[
        { to: "/personalliggare-for/fordonsservice/fordonsverkstad", label: "Fordonsverkstad" },
        { to: "/personalliggare-for/fordonsservice/dackverkstad", label: "Däckverkstad" },
        { to: "/personalliggare-for/fordonsservice/bilvard", label: "Bilvård och rekond" },
        { to: "/personalliggare-for/fordonsservice/plat-och-lackverkstad", label: "Plåt- och lackverkstad" },
        { to: "/personalliggare-for", label: "Alla branscher vi stödjer" },
        { to: "/pris", label: "Pris" },
      ]}
    />
  );
}
