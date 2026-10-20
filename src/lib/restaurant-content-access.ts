export function restaurantContentAvailable(brand: string, host: string): boolean {
  return brand === "personalloggen" || host === "localhost" || /^id-preview--[\w-]+\.lovable\.app$/.test(host);
}