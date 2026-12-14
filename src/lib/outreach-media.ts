import { BYGGLIGGAREN_STORE_LINKS, RESTAURANGBOKEN_STORE_LINKS } from "./app-store-links";

/** Shared by prepared outreach, not by receipts or sign-in emails. */
export const OUTREACH_MEDIA = {
  byggliggaren: {
    name: "Byggliggaren",
    appStore: BYGGLIGGAREN_STORE_LINKS.appStore!,
    youtube: "https://youtu.be/t9HoEnfBj6g",
  },
  restaurangboken: {
    name: "Restaurangboken",
    appStore: RESTAURANGBOKEN_STORE_LINKS.appStore!,
    youtube: "https://youtu.be/nBSXC58DqVU",
  },
} as const;

export type OutreachBrand = keyof typeof OUTREACH_MEDIA;

export function outreachMediaLines(brand: OutreachBrand): string[] {
  const m = OUTREACH_MEDIA[brand];
  return [
    `${m.name} finns även som app att ladda ner i App Store. Ni kan också använda tjänsten direkt i webbläsaren.`,
    m.appStore,
    "",
    `Se hur ${m.name} fungerar i vår korta film på YouTube:`,
    m.youtube,
    "",
  ];
}

/** Added links must not inherit the prepared-project link's label in HTML. */
export function outreachMediaLinkLabel(url: string): string | null {
  for (const m of Object.values(OUTREACH_MEDIA)) {
    if (url === m.appStore) return `Ladda ner ${m.name} i App Store`;
    if (url === m.youtube) return `Se hur ${m.name} fungerar på YouTube`;
  }
  return null;
}