export type BlogPost = {
  slug: string;
  title: string;
  date: string; // ISO yyyy-mm-dd
  excerpt: string;
  content: { type: "p" | "h2"; text: string }[];
};

export const BLOG_POSTS: BlogPost[] = [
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
