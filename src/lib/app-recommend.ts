import { BYGGLIGGAREN_STORE_LINKS, RESTAURANGBOKEN_STORE_LINKS } from "./app-store-links";

export function appRecommendation(restaurant: boolean) {
  return restaurant
    ? { name: "Restaurangboken", url: "https://restaurangboken.se", message: "Jag använder Restaurangboken för personalliggare, schema och egenkontroll. Kika gärna på appen du också!", stores: RESTAURANGBOKEN_STORE_LINKS }
    : { name: "Byggliggaren", url: "https://byggliggaren.com", message: "Jag använder Byggliggaren för digital personalliggare och enklare projektadministration. Kika gärna på appen du också!", stores: BYGGLIGGAREN_STORE_LINKS };
}

export function appInvitationLinks(restaurant: boolean, phone: string, email: string, message: string) {
  const brand = appRecommendation(restaurant);
  const body = `${message.trim() || brand.message}\n\n${brand.url}`;
  return { body, sms: `sms:${phone.replace(/[^+\d]/g, "")}?body=${encodeURIComponent(body)}`, email: `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(`Tips om ${brand.name}`)}&body=${encodeURIComponent(body)}` };
}