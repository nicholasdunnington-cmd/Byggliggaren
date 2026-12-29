/** Browser-safe: superadminens meny med sju delar; undersidor och leadslistor samlas här så menyn och sidorna aldrig går isär. */
import type { LeadSource } from "./lead-followups";

export type AdminSite = "byggliggaren" | "restaurangboken" | "entreprenadkoll";
export const ADMIN_SITES: { id: AdminSite; label: string }[] = [
  { id: "byggliggaren", label: "Byggliggaren" },
  { id: "restaurangboken", label: "Restaurangboken" },
  { id: "entreprenadkoll", label: "Entreprenadkoll" },
];

export type AdminLeadList = { path: string; label: string; sites: AdminSite[]; sources: LeadSource[] };
/** Alla leadslistor, i den ordning de visas under Leads. */
export const ADMIN_LEAD_LISTS: AdminLeadList[] = [
  { path: "/admin/nya-verkstader", label: "Nya verkstäder", sites: ["byggliggaren"], sources: ["verkstad"] },
  { path: "/admin/projektledare", label: "KA & projektledare", sites: ["byggliggaren"], sources: ["konsult"] },
  { path: "/admin/entreprenorer", label: "Tak, fasad & mark", sites: ["byggliggaren"], sources: ["entreprenor"] },
  { path: "/admin/redovisningsbyraer", label: "Redovisningsbyråer", sites: ["byggliggaren", "restaurangboken"], sources: ["redovisning"] },
  { path: "/admin/bygglov", label: "Bygglov", sites: ["byggliggaren"], sources: ["bygglov"] },
  { path: "/admin/upphandlingar", label: "Tilldelade upphandlingar", sites: ["byggliggaren"], sources: ["upphandling"] },
  { path: "/admin/nya-restauranger", label: "Restauranger (SCB)", sites: ["restaurangboken"], sources: ["restaurang", "restaurang_befintlig"] },
  { path: "/admin/restaurangleads", label: "Restauranger (Google Maps)", sites: ["restaurangboken"], sources: ["restaurang_maps"] },
  { path: "/admin/hantverkare", label: "Små hantverksbolag", sites: ["entreprenadkoll"], sources: ["hantverkare"] },
];

export type AdminPage = { path: string; label: string };
export type AdminSection = { id: string; label: string; pages: AdminPage[] };
export const ADMIN_LEADS_PATH = "/admin/leads";
export const ADMIN_SECTIONS: AdminSection[] = [
  { id: "besokare", label: "Besökare", pages: [{ path: "/admin/analytics", label: "Besökare" }] },
  { id: "kunder", label: "Projekt & kunder", pages: [
    { path: "/admin/projekt", label: "Projekt" },
    { path: "/admin/entreprenadkoll", label: "Entreprenadkoll" },
  ] },
  { id: "ekonomi", label: "Ekonomi", pages: [
    { path: "/admin/betalningar", label: "Betalningar" },
    { path: "/admin/bokforing", label: "Bokföring" },
  ] },
  { id: "utskick", label: "Utskick & uppföljning", pages: [{ path: "/admin/utskick", label: "Utskick & uppföljning" }] },
  { id: "leads", label: "Leads", pages: [
    { path: ADMIN_LEADS_PATH, label: "Översikt" },
    ...ADMIN_LEAD_LISTS.map(({ path, label }) => ({ path, label })),
  ] },
  { id: "notiser", label: "Popuper & notiser", pages: [{ path: "/admin/notiser", label: "Popuper & notiser" }] },
  { id: "drift", label: "Koll & drift", pages: [
    { path: "/admin/varumarken", label: "Varumärkesrisk" },
    { path: "/admin/email-templates", label: "Mailmallar" },
    { path: "/admin/emails", label: "Mailaktivitet" },
    { path: "/admin/errors", label: "Felloggar" },
  ] },
];

const clean = (pathname: string) => pathname.replace(/\/+$/, "") || "/";
/** Menydelen som en adress hör till; sidor utanför menyn (t.ex. äldre direktlänkar) ger null. */
export function adminSectionFor(pathname: string): AdminSection | null {
  const p = clean(pathname);
  return ADMIN_SECTIONS.find((s) => s.pages.some((page) => page.path === p)) ?? null;
}
/** Leadslistor för vald sajt; "alla" visar samtliga. */
export function leadListsForSite(site: AdminSite | "alla"): AdminLeadList[] {
  return site === "alla" ? ADMIN_LEAD_LISTS : ADMIN_LEAD_LISTS.filter((l) => l.sites.includes(site));
}
/** Sajtfiltret som passar den lista man står på: listans egen sajt när den bara hör till en, annars alla. */
export function leadSiteForPath(pathname: string): AdminSite | "alla" {
  const list = ADMIN_LEAD_LISTS.find((l) => l.path === clean(pathname));
  return list && list.sites.length === 1 ? (list.sites[0] ?? "alla") : "alla";
}
