export type BlogPost = {
  slug: string;
  title: string;
  date: string; // ISO yyyy-mm-dd
  excerpt: string;
  content: { type: "p" | "h2"; text: string }[];
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "id06-inget-krav-for-personalliggare",
    title: "ID06 är inget krav för en godkänd personalliggare",
    date: "2026-05-24",
    excerpt:
      "Många tror att ID06 är ett krav för att ha en godkänd personalliggare – men Skatteverket kräver det inte. Här reder vi ut vad som faktiskt gäller.",
    content: [
      {
        type: "p",
        text: "Många tror att ID06 är ett krav för att ha en godkänd personalliggare, främst eftersom stora byggarbetsplatser och många entreprenörer använder systemet. Det har nästan blivit synonymt med digital personalliggare i byggbranschen.",
      },
      {
        type: "p",
        text: "Men Skatteverket kräver egentligen inte ID06 i sig, utan att personalliggaren uppfyller reglerna kring registrering och närvaro. Därför finns det idag flera enklare och billigare digitala lösningar som uppfyller kraven utan dyra kort, läsare eller abonnemang.",
      },
      {
        type: "p",
        text: "Byggliggaren.com hjälper små entreprenörer att möta Skatteverkets krav på personalliggare på ett smidigt sätt, utan onödig administration och med ett system som fungerar även för mindre team.",
      },
    ],
  },
  {
    slug: "nya-krav-byggliggare-personalliggare-2027",
    title: "Nya krav på byggliggare och personalliggare i byggbranschen 2027",
    date: "2026-05-20",
    excerpt:
      "Från den 1 januari 2027 föreslås skärpta krav på byggliggare och personalliggare på svenska byggarbetsplatser.",
    content: [
      {
        type: "p",
        text: "Från den 1 januari 2027 föreslås skärpta krav på byggliggare och personalliggare på svenska byggarbetsplatser. De nya reglerna ska ge Skatteverket bättre kontroll och motverka svartarbete i byggbranschen.",
      },
      {
        type: "p",
        text: "För företag innebär förslaget bland annat tydligare krav på registrering av personal, identifiering av arbetsgivare och ökad användning av digital personalliggare i byggbranschen.",
      },
      {
        type: "p",
        text: "För byggherrar och entreprenörer blir det därför viktigt att använda ett system för byggliggare som uppfyller de nya lagkraven.",
      },
      {
        type: "p",
        text: "Byggliggaren.com erbjuder en smidig och prisvärd digital byggliggare som hjälper företag att uppfylla kraven från Skatteverket – både idag och inför de nya reglerna 2027.",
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
