import { createFileRoute } from "@tanstack/react-router";
import { IndustryPage, industryHead, type Faq } from "@/components/IndustryPage";
import heroImage from "@/assets/bransch-restaurang.jpg";

const FAQ: Faq[] = [
  {
    q: "Måste en restaurang föra personalliggare?",
    a: "Ja. Restaurangverksamhet är en av de branscher där Skatteverket kräver personalliggare, och kravet omfattar även gatukök, kaféer, personalmatsalar, cateringverksamhet, centralkök, pizzabutiker och liknande ställen där man kan hämta mat. Alla som är verksamma i lokalen ska registreras när de börjar och slutar arbeta – även den som bara hjälper till en kvart i disken.",
  },

  {
    q: "Vilka undantag finns för restauranger?",
    a: "Enskild näringsverksamhet där bara du själv arbetar behöver ingen liggare, och detsamma gäller om enbart du och dina närstående är verksamma i verksamheten. Så snart en enda anställd, timvikarie eller inhyrd person arbetar i lokalen gäller kravet. Undantaget för närstående faller också bort om verksamheten drivs som aktiebolag med anställda utanför familjen.",
  },
  {
    q: "Räknas extrapersonal och timanställda vid en helgrusning?",
    a: "Ja, och det är just där de flesta bristerna hittas. Den som rycker in ett pass, en praktikant från restaurangskolan eller en inhyrd diskare ska registreras precis som ordinarie kockar och servitörer. Registreringen ska göras när personen börjar arbeta, inte i efterhand när passet är slut.",
  },
  {
    q: "Vad händer vid en kontroll från Skatteverket?",
    a: "Kontrollen sker oanmält, ofta mitt i lunchrusningen eller en fredagskväll. Kontrollanten vill se liggaren direkt i lokalen och jämför den mot vilka som faktiskt står i köket och i baren. Med Byggliggaren öppnar du realtidsvyn i mobilen och visar vilka som är incheckade just nu, plus historiken bakåt.",
  },
  {
    q: "Hur höga är kontrollavgifterna om liggaren saknas eller är felaktig?",
    a: "Skatteverket kan ta ut en kontrollavgift på 12 500 kr när personalliggare saknas eller inte är förd på rätt sätt, plus 2 500 kr för varje person som är verksam i lokalen men inte finns dokumenterad. En kväll med fem oregistrerade extrapersonal kan alltså kosta 25 000 kr i tillägg.",
  },
  {
    q: "Hur kommer jag igång med Byggliggaren för min restaurang?",
    a: "Skapa ett konto, lägg upp restaurangen som ett arbetsställe, skriv ut QR-koden och sätt upp den vid personalingången eller i omklädningsrummet. Personalen checkar in med sin egen mobil på några sekunder, eller på en platta du sätter på väggen. Det kostar 249 kr per månad exkl. moms utan bindningstid.",
  },
];

export const Route = createFileRoute("/personalliggare-for/restaurang")({
  head: () =>
    industryHead({
      slug: "restaurang",
      title: "Personalliggare för restaurang, café & bar | Byggliggaren",
      description:
        "Personalliggare för restaurang, café, bar och catering. Digital in- och utcheckning som möter Skatteverkets krav. 249 kr/mån exkl. moms.",
      ogTitle: "Personalliggare för restaurang, café & bar – enkelt och lagenligt",
      crumbLabel: "Restaurang, café & bar",
      faq: FAQ,
    }),
  component: RestaurangPage,
});

function RestaurangPage() {
  return (
    <IndustryPage
      industry="restaurang, café och bar"
      crumbLabel="Restaurang, café & bar"
      badge="För restaurang, café, bar, pizzeria och catering"
      image={{
        src: heroImage,
        alt: "Kökspersonal i restaurang, café och bar checkar in i personalliggare på en platta",
      }}
      intro="Restaurang, café och bar har Sveriges rörligaste personalstyrka. Byggliggaren ger dig en digital personalliggare där kockar, baristor, servitörer, diskare och extrapersonal checkar in på några sekunder – och där du kan visa liggaren direkt i mobilen när Skatteverket står i dörren."
      pain={{
        heading: "Restaurang, café och bar: hög omsättning och extrapass",
        paragraphs: [
          "Få branscher byter personal så ofta som restaurang, café och bar. Timanställda, säsongspersonal, studenter som tar ett pass i veckan och inhyrda från bemanningsföretag rör sig in och ut ur köket och baren. En pappersliggare i en mapp bakom kassan hinner sällan bli uppdaterad när det står 40 kuvert i kö eller kön ringlar sig till baren.",
          "Vid rusning är det dessutom vanligt att någon rycker in i sista minuten. Den som kommer in för att hjälpa till två timmar en fredagskväll ska registreras precis som ordinarie personal – och det är exakt de passen som saknas i liggaren när kontrollanten räknar huvuden i köket och bakom baren.",
          "Konsekvensen är kännbar. Skatteverkets kontroller i restaurang-, café- och barbranschen är oanmälda och sker när det är full drift. Saknas registreringar tas kontrollavgift ut på plats, oavsett om personen var lönerapporterad eller inte.",
        ],
      }}
      rules={{
        heading: "Regelverk — vad gäller för restaurang, café och bar",
        paragraphs: [
          "Restaurang-, café- och barverksamhet omfattas av kravet på personalliggare enligt skatteförfarandelagen. Kravet gäller alla former av näringsverksamhet där mat och dryck tillagas och serveras: restaurang, pizzeria, café, konditori, bar, nattklubb, lunchservering, gatukök, personalmatsal, centralkök, cateringkök och ställen där man kan hämta mat. Så snart det finns anställda, inhyrda eller timvikarier i lokalen gäller kravet.",

          "Verksamhetsansvarig är den som bedriver näringsverksamheten i lokalen – bolaget eller den enskilda näringsidkaren. Ansvaret kan inte flyttas till en anställd restaurangchef, även om denne sköter det praktiska. Liggaren ska finnas tillgänglig i verksamhetslokalen och uppgifterna ska sparas i två år.",
        ],
        bullets: [
          "Alla verksamma i lokalen registreras – anställda, timvikarier, inhyrda, praktikanter och extrapersonal",
          "Registrering ska ske när arbetet börjar och när det slutar, inte i efterhand",
          "Undantag: enskild näringsverksamhet där bara du eller du och närstående arbetar",
          "Liggaren ska kunna visas direkt vid oanmält kontrollbesök",
          "Kontrollavgift 12 500 kr plus 2 500 kr per oregistrerad person",
        ],
      }}
      how={{
        heading: "Så fungerar Byggliggaren för restaurang, café och bar",
        items: [
          {
            title: "QR-incheckning vid personalingången",
            text: "Skriv ut QR-koden och sätt upp den där personalen kommer in. Kocken eller baristan skannar med sin egen mobil, eller på en platta på väggen – ingen kortläsare och ingen utbildning behövs.",
          },
          {
            title: "Realtidsvy vid kontroll",
            text: "Öppna liggaren i mobilen och visa vilka som är incheckade just nu. Kontrollanten kan jämföra direkt mot köket och baren utan att du behöver leta i pärmar.",
          },
          {
            title: "Automatisk utcheckning nattetid",
            text: "Ställ in en tid när alla checkas ut automatiskt, så att glömda utcheckningar efter ett sent kvällspass inte ligger kvar och gör liggaren felaktig.",
          },
          {
            title: "Export och historik",
            text: "Ladda ner liggaren som PDF, Excel eller CSV, och koppla arbetade timmar vidare mot ekonomisystemet i stället för att räkna pass manuellt.",
          },
        ],
      }}
      faqHeading="Vanliga frågor om personalliggare i restaurang, café och bar"
      faq={FAQ}
      closing={{
        heading: "Sätt upp personalliggaren för restaurang, café eller bar idag",
        text: "Skapa arbetsstället, skriv ut QR-koden och sätt upp den vid personalingången. Klart på fem minuter, 249 kr/mån exkl. moms utan bindningstid.",
      }}
      related={[
        { to: "/personalliggare-for", label: "Alla branscher vi stödjer" },
        { to: "/pris", label: "Pris" },
        { to: "/om-oss", label: "Om oss" },
      ]}
    />
  );
}
