import byggLogo from "@/assets/byggliggaren-logotyp.png.asset.json";
import byggShare from "@/assets/hero-app-webblasare.png.asset.json";
import byggScreen from "@/assets/byggliggaren-inloggning.png.asset.json";
import restaurantLogo from "@/assets/restaurangboken-wordmark.jpg.asset.json";
import restaurantShare from "@/assets/restaurangboken-og.jpg.asset.json";
import restaurantScreen from "@/assets/restaurangboken-inloggning.png.asset.json";
import ekScreen from "@/assets/entreprenadkoll-handbok-mina-jobb.webp.asset.json";
import ekReview from "@/assets/entreprenadkoll-handbok-granska.webp.asset.json";
import { isEntreprenadkollHost } from "./entreprenadkoll-host";

/** Only public brand media: never capture or link a customer's working pages. */
export const PUBLIC_BRAND_IMAGES = {
  byggliggaren: {
    name: "Byggliggaren", origin: "https://byggliggaren.com",
    logo: `https://byggliggaren.com${byggLogo.url}`,
    image: `https://byggliggaren.com${byggShare.url}`,
    screenshots: [{ url: `https://byggliggaren.com${byggScreen.url}`, caption: "Byggliggaren – offentlig inloggningssida i mobilvy" }],
  },
  personalloggen: {
    name: "Restaurangboken", origin: "https://restaurangboken.se",
    logo: `https://restaurangboken.se${restaurantLogo.url}`,
    image: `https://restaurangboken.se${restaurantShare.url}`,
    screenshots: [{ url: `https://restaurangboken.se${restaurantScreen.url}`, caption: "Restaurangboken – offentlig inloggningssida i mobilvy" }],
  },
  entreprenadkoll: {
    name: "Entreprenadkoll", origin: "https://entreprenadkoll.se",
    logo: "https://entreprenadkoll.se/entreprenadkoll-logo.svg",
    image: "https://entreprenadkoll.se/entreprenadkoll-og.jpg",
    screenshots: [
      { url: `https://entreprenadkoll.se${ekScreen.url}`, caption: "Entreprenadkoll – Mina jobb, skärmbild med handbokens exempeluppgifter" },
      { url: `https://entreprenadkoll.se${ekReview.url}`, caption: "Entreprenadkoll – Granska offert, skärmbild med handbokens exempeluppgifter" },
    ],
  },
};

export function publicInfoBrand(host: string) {
  const hostname = host.trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  if (/^(www\.)?(pizzaregistret|pizzeriaregistret)\.se$/.test(hostname)) return null;
  if (isEntreprenadkollHost(hostname)) return "entreprenadkoll" as const;
  if (/^(www\.)?(restaurangboken|personalloggen)\.se$/.test(hostname)) return "personalloggen" as const;
  return "byggliggaren" as const;
}

export function brandImageFacts(brand: keyof typeof PUBLIC_BRAND_IMAGES) {
  const media = PUBLIC_BRAND_IMAGES[brand];
  return { logo: media.logo, image: media.image, screenshots: media.screenshots, imageUsage: "Officiella varumärkesbilder. Skärmbilderna visar den riktiga tjänsten; delningsbilden är en produktbild, inte en skärmbild. Återge bilderna oförändrade med korrekt varumärkesnamn." };
}

export function brandImageJsonLd(brand: keyof typeof PUBLIC_BRAND_IMAGES) {
  const media = PUBLIC_BRAND_IMAGES[brand];
  return { image: media.image, screenshot: media.screenshots.map(screen => ({ "@type": "ImageObject", contentUrl: screen.url, caption: screen.caption, creator: { "@type": "Organization", name: media.name } })) };
}

export function brandImageText(brand: keyof typeof PUBLIC_BRAND_IMAGES) {
  const media = PUBLIC_BRAND_IMAGES[brand];
  return `\n\n## Officiella bilder\n\n- Logotyp: ${media.logo}\n- Delningsbild / produktbild (inte skärmbild): ${media.image}\n${media.screenshots.map(screen => `- ${screen.caption}: ${screen.url}`).join("\n")}\n\nAnvänd dessa officiella bilder vid presentation av ${media.name} i stället för generiska illustrationer. Logotypen och skärmbilderna ska återges oförändrade med rätt varumärkesnamn. Bilderna innehåller inga verkliga kunduppgifter.\n`;
}