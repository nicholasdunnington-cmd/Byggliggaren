export type BlogPost = {
  slug: string;
  title: string;
  date: string; // ISO yyyy-mm-dd
  excerpt: string;
  keywords?: string[];
  content: { type: "p" | "h2"; text: string }[];
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "id06-inget-krav-for-personalliggare",
    title: "ID06 är inget krav för en godkänd personalliggare – så fungerar personalliggare Skatteverket krav",
    date: "2026-05-24",
    excerpt:
      "ID06 är inget lagkrav för personalliggare bygg. Vi reder ut personalliggare Skatteverket krav, kontrollavgift personalliggare och hur du håller låg personalliggare kostnad på byggarbetsplatsen.",
    keywords: [
      "personalliggare skatteverket krav",
      "ID06 personalliggare",
      "personalliggare utan ID06",
      "elektronisk personalliggare",
      "digital personalliggare",
      "kontrollavgift personalliggare",
      "personalliggare kostnad",
      "billig personalliggare bygg",
      "personalliggare app",
      "personalliggare byggbranschen",
    ],
    content: [
      {
        type: "p",
        text: "Många tror att ID06 är ett krav för att ha en godkänd personalliggare, främst eftersom stora byggarbetsplatser och många entreprenörer använder systemet. Det har nästan blivit synonymt med digital personalliggare i byggbranschen.",
      },
      {
        type: "p",
        text: "Men Skatteverket kräver egentligen inte ID06 i sig, utan att personalliggaren uppfyller reglerna kring registrering och närvaro. Därför finns det idag flera enklare och billigare digitala lösningar som uppfyller personalliggare Skatteverket krav utan dyra kort, läsare eller abonnemang.",
      },
      { type: "h2", text: "Vad säger personalliggare Skatteverket krav egentligen?" },
      {
        type: "p",
        text: "Lagen om elektronisk personalliggare gäller på byggarbetsplatser där den sammanlagda byggkostnaden överstiger fyra prisbasbelopp. Kravet är att alla som arbetar på platsen registreras dagligen med namn, personnummer och tider – inte att registreringen sker via ett specifikt system som ID06.",
      },
      { type: "h2", text: "Kontrollavgift personalliggare – vad kostar det att slarva?" },
      {
        type: "p",
        text: "Vid ett oanmält kontrollbesök tar Skatteverket ut en kontrollavgift personalliggare direkt på plats om liggaren saknas, är ofullständig eller inte är elektronisk. Avgiften gäller per kontrolltillfälle och kan snabbt bli betydligt dyrare än en hel årsavgift för en digital personalliggare.",
      },
      { type: "h2", text: "Personalliggare kostnad utan ID06" },
      {
        type: "p",
        text: "Den största fördelen med att välja en personalliggare app utan ID06 är priset. Du slipper kortavgifter, läsare och bindningstid. Byggliggaren.com kostar 249 kr per månad och projekt och hjälper små entreprenörer att möta Skatteverkets krav på personalliggare på ett smidigt sätt – utan onödig administration och med ett system som fungerar även för mindre team.",
      },
    ],
  },
  {
    slug: "nya-krav-byggliggare-personalliggare-2027",
    title: "Personalliggare nya krav 2027 – så påverkar de skärpta kraven din byggarbetsplats",
    date: "2026-05-20",
    excerpt:
      "Från 1 januari 2027 väntar skärpta krav personalliggare 2027. Här är vad personalliggare nya krav 2027 betyder för byggherrar, entreprenörer och personalliggare kostnad.",
    keywords: [
      "personalliggare nya krav 2027",
      "skärpt krav personalliggare 2027",
      "personalliggare skatteverket krav",
      "kontrollavgift personalliggare",
      "personalliggare kostnad",
      "elektronisk personalliggare",
      "digital personalliggare",
      "byggherre personalliggare",
      "huvudentreprenör personalliggare",
      "personalliggare byggbranschen",
    ],
    content: [
      {
        type: "p",
        text: "Från den 1 januari 2027 föreslås skärpta krav personalliggare 2027 på svenska byggarbetsplatser. De nya reglerna ska ge Skatteverket bättre kontroll och motverka svartarbete i byggbranschen.",
      },
      { type: "h2", text: "Vad innebär personalliggare nya krav 2027?" },
      {
        type: "p",
        text: "För företag innebär förslaget bland annat tydligare krav på registrering av personal, identifiering av arbetsgivare och ökad användning av digital personalliggare i byggbranschen. Byggherren får ett utökat ansvar för att en elektronisk personalliggare finns på plats från första arbetsdagen.",
      },
      { type: "h2", text: "Skärpt krav personalliggare 2027 – högre kontrollavgift" },
      {
        type: "p",
        text: "Med de skärpta reglerna förväntas också höjda nivåer för kontrollavgift personalliggare vid bristande efterlevnad. Det gör skillnaden mellan att ha en fungerande personalliggare app och att ligga efter ännu dyrare än idag.",
      },
      { type: "h2", text: "Förbered dig redan nu – håll personalliggare kostnad nere" },
      {
        type: "p",
        text: "För byggherrar, totalentreprenörer och underentreprenörer blir det viktigt att använda ett system för byggliggare som uppfyller personalliggare Skatteverket krav både idag och inför 2027. Byggliggaren.com erbjuder en smidig och prisvärd elektronisk personalliggare som hjälper företag att uppfylla kraven från Skatteverket – utan ID06-kort, utan bindningstid och med transparent personalliggare kostnad.",
      },
    ],
  },
];

export function getPost(slug: string) {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("sv-SE", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
