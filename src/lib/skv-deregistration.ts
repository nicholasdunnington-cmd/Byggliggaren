/** Only construction sites are registered with Skatteverket, so only they must be deregistered (within two weeks after the work ends). */
export function needsSkvDeregistration(p: { site_brand: string; industry?: string | null }): boolean {
  return p.site_brand === "byggliggaren" && (p.industry ?? "bygg") === "bygg";
}
/** Show the overview reminder from the planned end date onward. */
export function showDeregistrationReminder(p: { site_brand: string; industry?: string | null; end_date?: string | null }, today: string): boolean {
  return needsSkvDeregistration(p) && !!p.end_date && p.end_date <= today;
}
export const SKV_DEREGISTER_TEXT = "När bygget är klart ska byggherren avanmäla byggarbetsplatsen hos Skatteverket inom två veckor. Det görs i Skatteverkets e-tjänst för personalliggare bygg.";
export const SKV_BYGG_URL = "https://www.skatteverket.se/foretag/arbetsgivare/personalliggare/personalliggarebyggbranschen/byggherrensskyldigheter.4.5a85666214dbad743ff86a4.html";
