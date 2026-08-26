import { createFileRoute } from "@tanstack/react-router";
import { IndustryPage, industryHead, type Faq } from "@/components/IndustryPage";
import heroImage from "@/assets/bransch-livsmedelsgrossist.jpg";

const FAQ: Faq[] = [
  {
    q: "Måste en livsmedelsgrossist föra personalliggare?",
    a: "Ja. Kravet på personalliggare gäller partihandel med livsmedel, drycker och tobak sedan reglerna utökades 2018. Det omfattar grossistverksamhet där livsmedel, drycker eller tobaksvaror lagras, hanteras och säljs vidare till andra företag – lager, terminal och plockverksamhet i partihandelsledet.",
  },

  {
    q: "Vilka undantag finns för livsmedels- och tobaksgrossister?",
    a: "Enskild näringsverksamhet där bara du själv, eller du och dina närstående, är verksamma är undantagen. Ren detaljhandel som livsmedelsbutik omfattas inte av branschkravet, och inte heller tillverkande livsmedelsindustri – det är partihandelsledet som är utpekat. Har du både butik och grossistverksamhet är det grossistdelen som ska ha liggare.",
  },
  {
    q: "Vi kör treskift på lagret – hur ska liggaren föras då?",
    a: "Registreringen ska ske när varje person börjar och slutar arbeta, oavsett tid på dygnet. Det innebär att nattskiftet ska checka in på samma sätt som dagskiftet. En digital liggare löser det utan att någon behöver ansvara för en pärm vid skiftbyte, och glömda utcheckningar kan stängas automatiskt vid en satt tid.",
  },
  {
    q: "Gäller kravet även bemanningspersonal och tillfälliga plockare?",
    a: "Ja. Alla som är verksamma i lokalen ska framgå av en personalliggare, inklusive inhyrda från bemanningsföretag, säsongspersonal inför högtider och tillfälliga plockare. Bemanningsföretagets personal registreras för det bolag de arbetar för – i Byggliggaren kan flera bolag checka in på samma arbetsställe.",
  },
  {
    q: "Vad händer vid en kontroll och hur höga är kontrollavgifterna?",
    a: "Skatteverket gör oanmälda besök på lagret eller terminalen och vill se liggaren direkt. Saknas den eller är den inte förd på rätt sätt kan kontrollavgift tas ut med 12 500 kr per kontroll, plus 2 500 kr för varje person som är verksam men inte dokumenterad. På ett lager med många inhyrda blir tillägget snabbt stort.",
  },
  {
    q: "Hur kommer jag igång med Byggliggaren för grossistverksamheten?",
    a: "Lägg upp varje lager eller terminal som ett eget arbetsställe, skriv ut QR-koden och sätt upp den vid personalingången och vid lastkajen. Personalen checkar in med mobilen eller på en platta vid ingången. 299 kr per månad och arbetsställe exkl. moms, utan bindningstid.",
  },
];

export const Route = createFileRoute("/personalliggare-for/livsmedelsgrossist")({
  head: () =>
    industryHead({
      slug: "livsmedelsgrossist",
      title: "Personalliggare för livsmedelsgrossist | Byggliggaren",
      description:
        "Personalliggare livsmedelsgrossist: digital incheckning för lager och terminal med skiftgång. Möter Skatteverkets krav. 299 kr/mån exkl. moms.",
      ogTitle: "Personalliggare för livsmedelsgrossist – enkelt och lagenligt",
      crumbLabel: "Livsmedelsgrossist",
      faq: FAQ,
    }),
  component: LivsmedelsgrossistPage,
});

function LivsmedelsgrossistPage() {
  return (
    <IndustryPage
      industry="livsmedelsgrossist"
      crumbLabel="Livsmedelsgrossist"
      badge="För partihandel med livsmedel och tobak"
      image={{
        src: heroImage,
        alt: "Lagerpersonal hos livsmedelsgrossist checkar in i personalliggare på en platta",
      }}
      intro="Byggliggaren ger grossistverksamheten en digital personalliggare per lager och terminal. Skiftpersonal och inhyrda plockare checkar in med QR-kod vid ingången, och du kan visa liggaren i realtid när Skatteverket gör ett oanmält besök."
      pain={{
        heading: "Grossistens verklighet: skiftgång och många arbetsställen",
        paragraphs: [
          "Partihandel med livsmedel går dygnet runt. Nattskift som plockar inför morgonens leveranser, dagskift som tar emot pallar och ett kvällsskift som packar färskvaror – bemanningen byts flera gånger per dygn och ingen enskild person har överblick över hela lokalen.",
          "Många grossister har dessutom verksamhet på flera adresser: ett centrallager, en terminal och kanske ett kyllager i en annan del av landet. Varje verksamhetslokal ska ha sin egen liggare, och det blir snabbt ohanterligt om det sköts på papper i respektive lokal.",
          "Till det kommer den stora andelen inhyrd personal. Bemanningsplockare inför jul och påsk, chaufförer som hjälper till i plocket och säsongspersonal ska alla framgå av en liggare. Vid ett oanmält kontrollbesök är det just de personerna som saknas – och kontrollavgiften räknas per person.",
        ],
      }}
      rules={{
        heading: "Regelverk — vad gäller för just livsmedelsgrossister",
        paragraphs: [
          "Partihandel med livsmedel, drycker och tobaksvaror blev en personalliggarbransch när reglerna utökades den 1 juli 2018. Kravet gäller grossistledet: verksamhet där varorna lagras och säljs vidare till andra företag, inte detaljhandelsbutiken och inte den tillverkande livsmedelsindustrin.",

          "Verksamhetsansvarig är den som bedriver näringsverksamheten i lokalen. Liggaren förs per verksamhetslokal, vilket innebär en liggare per lager eller terminal. Uppgifterna ska finnas tillgängliga i lokalen och sparas i två år.",
        ],
        bullets: [
          "Gäller partihandel med livsmedel och tobak – grossistledet, inte butik",
          "En liggare per verksamhetslokal: centrallager, terminal och kyllager var för sig",
          "Skiftpersonal, inhyrda plockare och säsongspersonal ska registreras",
          "Undantag: enskild näringsverksamhet med bara dig eller närstående verksamma",
          "Kontrollavgift 12 500 kr plus 2 500 kr per person som saknas i liggaren",
        ],
      }}
      how={{
        heading: "Så fungerar Byggliggaren för grossistverksamhet",
        items: [
          {
            title: "Ett arbetsställe per lager",
            text: "Lägg upp centrallager, terminal och kyllager separat med egen QR-kod, så att varje lokal har en korrekt egen liggare.",
          },
          {
            title: "Incheckning som klarar skiftbyten",
            text: "Personalen skannar QR-koden vid personalingången med sin egen mobil. Nattskiftet registreras på samma sätt som dagskiftet, utan att någon behöver ansvara för en pärm.",
          },
          {
            title: "Bemanningsbolag i samma liggare",
            text: "Inhyrd personal checkar in under sitt eget bolag på samma arbetsställe, så det är tydligt vem som arbetar för vem vid en kontroll.",
          },
          {
            title: "Export och integration",
            text: "Exportera liggaren till PDF, Excel eller CSV och skicka arbetade timmar vidare mot ekonomisystemet i stället för att sammanställa skiftlistor manuellt.",
          },
        ],
      }}
      faqHeading="Vanliga frågor om personalliggare för livsmedelsgrossister"
      faq={FAQ}
      closing={{
        heading: "Kom igång med lagrets personalliggare",
        text: "Lägg upp arbetsstället, skriv ut QR-koden och sätt upp den vid personalingången och lastkajen. 299 kr/mån exkl. moms, utan bindningstid.",
      }}
      related={[
        { to: "/personalliggare-for", label: "Alla branscher vi stödjer" },
        { to: "/pris", label: "Pris" },
        { to: "/om-oss", label: "Om oss" },
      ]}
    />
  );
}
