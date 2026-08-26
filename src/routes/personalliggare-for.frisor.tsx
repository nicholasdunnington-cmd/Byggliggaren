import { createFileRoute } from "@tanstack/react-router";
import { IndustryPage, industryHead, type Faq } from "@/components/IndustryPage";
import heroImage from "@/assets/bransch-frisor.jpg";

const FAQ: Faq[] = [
  {
    q: "Måste en frisörsalong föra personalliggare?",
    a: "Ja. Frisörverksamhet och all annan hårvård omfattas av kravet på personalliggare. Sedan reglerna utökades gäller det även hela kropps- och skönhetsvårdsbranschen – nagelsalong, hudvård, makeup, massage, manikyr, pedikyr, piercing, solsprayning, tandblekning och tatuering. Alla som är verksamma i salongen ska registreras när de börjar och slutar arbeta.",
  },

  {
    q: "Vilka undantag finns för frisörer?",
    a: "Driver du salongen som enskild näringsidkare och arbetar helt själv behövs ingen liggare. Detsamma gäller om bara du och dina närstående är verksamma. Anställer du en frisör, tar in en elev eller låter någon utanför familjen arbeta i salongen gäller kravet från första dagen.",
  },
  {
    q: "Hur hanteras stolshyrning och egna företagare i salongen?",
    a: "En frisör som hyr stol och fakturerar sina egna kunder driver egen näringsverksamhet i lokalen och ska föra sin egen personalliggare för sin verksamhet. I praktiken behöver salongen ha ordning på vem som gör vad: den som är anställd hos dig registreras i din liggare, stolshyraren i sin. Med Byggliggaren kan flera företag checka in på samma arbetsställe utan att blanda ihop uppgifterna.",
  },
  {
    q: "Gäller kravet även deltidsanställda och elever?",
    a: "Ja. Deltid, timanställning, provanställning, praktikant och elev från gymnasiets frisörprogram ska alla registreras. Det spelar ingen roll om personen får lön, praktikersättning eller inget alls – det avgörande är att personen är verksam i lokalen.",
  },
  {
    q: "Vad händer vid en kontroll och hur höga är kontrollavgifterna?",
    a: "Skatteverket gör oanmälda besök i salongen och vill se liggaren på plats direkt. Kan den inte visas, eller stämmer den inte med vilka som klipper just då, kan en kontrollavgift på 12 500 kr tas ut plus 2 500 kr per person som är verksam men inte dokumenterad. För en salong med små marginaler motsvarar det flera veckors vinst.",
  },
  {
    q: "Hur kommer jag igång med Byggliggaren för min salong?",
    a: "Skapa ett konto, lägg upp salongen som arbetsställe och skriv ut QR-koden. Sätt upp den i personalutrymmet eller vid receptionen – personalen checkar in på surfplattan eller med sin egen mobil. Ingen kortläsare, ingen installation, 299 kr per månad exkl. moms utan bindningstid.",
  },
];

export const Route = createFileRoute("/personalliggare-for/frisor")({
  head: () =>
    industryHead({
      slug: "frisor",
      title: "Personalliggare för frisör | Byggliggaren",
      description:
        "Personalliggare frisör och salong: digital incheckning för anställda, deltid och elever. Möter Skatteverkets krav. 299 kr/mån exkl. moms.",
      ogTitle: "Personalliggare för frisör – enkelt och lagenligt",
      crumbLabel: "Frisör",
      faq: FAQ,
    }),
  component: FrisorPage,
});

function FrisorPage() {
  return (
    <IndustryPage
      industry="frisör"
      crumbLabel="Frisör"
      badge="För salong, skönhetsvård och kroppsvård"
      image={{
        src: heroImage,
        alt: "Salongspersonal hos frisör checkar in i personalliggare på en surfplatta",
      }}
      intro="Byggliggaren ger salongen en digital personalliggare som tar sekunder att använda mellan två kunder. Anställda, deltidare och elever checkar in via QR-kod på plattan i personalutrymmet – och du kan visa liggaren direkt när Skatteverket gör ett oanmält besök."
      pain={{
        heading: "Salongens verklighet: små marginaler och rörliga scheman",
        paragraphs: [
          "En frisörsalong drivs sällan med en administrativ funktion i bakgrunden. Du klipper själv, sköter bokningen, beställer produkter och håller koll på schemat. Personalliggaren blir lätt en pärm som fylls i på måndagen och glöms bort på torsdagen.",
          "Samtidigt är bemanningen sällan statisk. Deltidsanställda som jobbar två dagar i veckan, elever som praktiserar under terminen och stolshyrare som kommer och går på egna tider gör att lokalen kan ha helt olika uppsättning människor från dag till dag. I skönhetsvårdsbranschen tillkommer ofta nagel- eller hudvårdsplatser i samma lokal.",
          "Marginalerna i branschen är tunna, och Skatteverkets kontroller i kropps- och skönhetsvårdsbranschen är både oanmälda och återkommande. En kontrollavgift för en liggare som inte var uppdaterad kan äta upp vinsten från flera veckors klippningar.",
        ],
      }}
      rules={{
        heading: "Regelverk — vad gäller för just frisörer",
        paragraphs: [
          "Frisörverksamhet och all typ av hårvård har omfattats av kravet på personalliggare sedan reglerna infördes, och kravet gäller i dag hela kropps- och skönhetsvårdsbranschen. Det innebär att även nagelsalong, hudvård, hårborttagning, makeup, manikyr, pedikyr, massage, piercing, solsprayning, tandblekning och tatuering ska föra personalliggare i sin lokal.",

          "Verksamhetsansvarig är den som bedriver näringsverksamheten i salongen. Bedrivs flera verksamheter i samma lokal – till exempel en salong med en hyresstol eller en hudterapeut i ett eget rum – ansvarar varje näringsidkare för sin egen personal och sin egen liggare.",
        ],
        bullets: [
          "Gäller frisör, hårvård och övrig kropps- och skönhetsvård i samma lokal",

          "Anställda, deltid, timanställda, praktikanter och elever ska registreras",
          "Stolshyrare med egen verksamhet ansvarar för sin egen liggare",
          "Undantag: enskild näringsverksamhet där bara du eller närstående arbetar",
          "Kontrollavgift 12 500 kr plus 2 500 kr per person som saknas i liggaren",
        ],
      }}
      how={{
        heading: "Så fungerar Byggliggaren för frisörsalongen",
        items: [
          {
            title: "Incheckning på plattan i personalrummet",
            text: "En QR-kod på väggen räcker. Personalen skannar med mobilen eller trycker in sig på en surfplatta – snabbt nog att göras mellan två kunder.",
          },
          {
            title: "Flera företag i samma lokal",
            text: "Har du hyresstolar eller en hudterapeut i lokalen kan varje företag checka in på samma arbetsställe med tydlig uppdelning per bolag.",
          },
          {
            title: "Visa liggaren vid kontroll",
            text: "Öppna realtidsvyn i mobilen och visa vilka som arbetar just nu, samt historiken bakåt. Ingen pärm att leta efter i bakrummet.",
          },
          {
            title: "Timmar och underlag",
            text: "Exportera liggaren till PDF, Excel eller CSV och använd arbetade timmar som underlag för schemauppföljning och löneadministration.",
          },
        ],
      }}
      faqHeading="Vanliga frågor om personalliggare för frisörer"
      faq={FAQ}
      closing={{
        heading: "Kom igång med salongens personalliggare",
        text: "Skapa arbetsstället, skriv ut QR-koden och sätt upp den i personalutrymmet. 299 kr/mån exkl. moms, utan bindningstid.",
      }}
      related={[
        { to: "/personalliggare-for", label: "Alla branscher vi stödjer" },
        { to: "/pris", label: "Pris" },
        { to: "/om-oss", label: "Om oss" },
      ]}
    />
  );
}
