/** Browser-safe: förteckning över alla mejl som går ut från de tre sajterna, när de skickas och till vem. Visas under Koll & drift → Mailmallar. */
import type { AdminSite } from "./admin-nav";
import { followupEmail, originalEmail, toLeadItem, type LeadSource } from "./lead-followups";

export type MailGroupId = "konto" | "betalning" | "lopande" | "utskick" | "interna";
export const MAIL_GROUPS: { id: MailGroupId; title: string; intro: string }[] = [
  { id: "konto", title: "Konto & inloggning", intro: "Skickas direkt när någon skapar konto, loggar in eller ändrar sina uppgifter." },
  { id: "betalning", title: "Betalning & kvitton", intro: "Skickas vid start, betalning och när en betalning inte går igenom." },
  { id: "lopande", title: "Löpande i tjänsten", intro: "Påminnelser och besked till kunder, personal och slutkunder." },
  { id: "utskick", title: "Utskick & uppföljning", intro: "Säljmejl till leadslistorna och uppföljningen efteråt." },
  { id: "interna", title: "Interna mejl till oss", intro: "Går bara till vår egen inkorg." },
];

export type AuthMailType = "signup" | "magiclink" | "recovery" | "invite" | "email_change" | "reauthentication";
export type MailPreview =
  | { kind: "template"; name: string }
  | { kind: "auth"; type: AuthMailType }
  | { kind: "outreach"; source: LeadSource; step: "first" | "followup"; variant?: "A" | "B" };
export type MailEntry = { id: string; label: string; when: string; group: MailGroupId; sites: AdminSite[]; preview: MailPreview };

const B: AdminSite[] = ["byggliggaren"];
const R: AdminSite[] = ["restaurangboken"];
const E: AdminSite[] = ["entreprenadkoll"];
const BR: AdminSite[] = ["byggliggaren", "restaurangboken"];
const ALL: AdminSite[] = ["byggliggaren", "restaurangboken", "entreprenadkoll"];

const auth = (type: AuthMailType, label: string, when: string): MailEntry => ({ id: `auth-${type}`, label, when, group: "konto", sites: ALL, preview: { kind: "auth", type } });
const tpl = (name: string, label: string, when: string, group: MailGroupId, sites: AdminSite[]): MailEntry => ({ id: `tpl-${name}`, label, when, group, sites, preview: { kind: "template", name } });
const FOLLOWUP_WHEN = "Sju dagar efter första mejlet, om mottagaren inte svarat nej tack eller registrerat sig.";
function outreach(source: LeadSource, label: string, sites: AdminSite[], firstWhen: string, followupWhen = FOLLOWUP_WHEN): MailEntry[] {
  return [
    { id: `out-${source}-first`, label: `${label} – första mejlet`, when: firstWhen, group: "utskick", sites, preview: { kind: "outreach", source, step: "first" } },
    { id: `out-${source}-followup`, label: `${label} – uppföljning`, when: followupWhen, group: "utskick", sites, preview: { kind: "outreach", source, step: "followup" } },
  ];
}
const PLANNED = "Planeras under Utskick & uppföljning och skickas helgfria vardagar, eller skickas för hand från listan.";
const BY_HAND = "Skickas för hand från Mailaktivitet till valda mottagare.";

export const MAIL_CATALOG: MailEntry[] = [
  auth("signup", "Bekräfta e-postadress", "När någon skapar konto med e-post och lösenord."),
  auth("magiclink", "Inloggningslänk", "När någon väljer att logga in med länk via mejl."),
  auth("recovery", "Återställ lösenord", "När någon begär nytt lösenord."),
  auth("invite", "Inbjudan till konto", "När någon bjuds in att skapa konto."),
  auth("email_change", "Bekräfta ny e-postadress", "När någon byter e-postadress på sitt konto."),
  auth("reauthentication", "Verifieringskod", "När en känslig ändring kräver ny bekräftelse."),

  tpl("project-receipt", "Bekräftelse och kvitto", "När ett projekt aktiveras och betalas.", "betalning", B),
  tpl("monthly-receipt", "Månadens kvitto", "Efter varje månadsbetalning.", "betalning", B),
  tpl("renewal-reminder", "Påminnelse om slutdatum", "Inför projektets slutdatum.", "betalning", B),
  tpl("addon-trial-ending", "Tilläggets provperiod tar slut", "Strax innan provperioden för Arbetsmiljö & Entreprenaddagbok går ut.", "betalning", B),
  tpl("payment-failed", "Betalningen misslyckades", "När en kortbetalning inte går igenom.", "betalning", BR),
  tpl("payment-failed-final", "Betalningen misslyckades – sista påminnelsen", "Sista påminnelsen efter en misslyckad betalning.", "betalning", BR),
  tpl("loggen-free-start", "Gratismånaden har börjat", "När en ny verksamhet startar sin gratismånad.", "betalning", R),
  tpl("loggen-payment-receipt", "Kvitto på månadsbetalning", "Efter varje månadsbetalning.", "betalning", R),

  tpl("activation-reminder", "Kom igång – aktivera projektet", "Ett dygn efter att ett projekt skapats utan att aktiveras.", "lopande", B),
  tpl("project-activation-reminder", "Aktivera projektet så att medarbetare kan checka in", "Två dygn efter att ett projekt skapats utan att aktiveras.", "lopande", B),
  tpl("project-start-reminder", "Projektstart i morgon", "Kl. 14 dagen före startdatum, bara för oaktiverade byggprojekt.", "lopande", B),
  tpl("project-start-day-reminder", "Projektstart i dag", "Kl. 06:45 på startdagen, bara för oaktiverade byggprojekt.", "lopande", B),
  tpl("safety-round-reminder", "Dags för skyddsrond", "När det är dags för nästa skyddsrond, till BAS-U eller skyddsombud.", "lopande", B),
  tpl("control-access-request", "Kontrollbesök – lås upp personalliggaren", "När Skatteverket begär upplåsning från QR-skylten vid ett kontrollbesök.", "lopande", B),
  tpl("document-share", "Delade dokument", "När obligatoriska dokument delas från ett projekt.", "lopande", B),
  tpl("recommendation", "Rekommendation från kund", "När en kund tipsar någon om tjänsten.", "lopande", B),
  tpl("restaurant-staff-welcome", "Välkommen som personal", "När ny personal läggs till, högst en gång per person.", "lopande", R),
  tpl("restaurant-shift-published", "Nytt arbetspass", "När chefen publicerar ett pass för den anställde.", "lopande", R),
  tpl("restaurant-app-reminder", "Ladda ner appen", "Dagen efter att en ny verksamhet startat, högst en gång per kund.", "lopande", R),
  tpl("ek-customer-quote", "Kundens godkända offert", "Till slutkunden direkt efter att offerten godkänts.", "lopande", E),
  tpl("ek-job-approved", "Kunden har godkänt", "Till hantverkaren när kunden godkänt en offert eller ett tillägg.", "lopande", E),

  ...outreach("verkstad", "Nya verkstäder", B, PLANNED),
  ...outreach("konsult", "KA & projektledare", B, PLANNED),
  ...outreach("entreprenor", "Tak, fasad & mark", B, PLANNED),
  ...outreach("redovisning", "Redovisningsbyråer", BR, PLANNED),
  ...outreach("bygglov", "Bygglov", B, PLANNED),
  ...outreach("upphandling", "Tilldelade upphandlingar", B, PLANNED),
  ...outreach("restaurang", "Nya restauranger", R, PLANNED),
  ...outreach("restaurang_befintlig", "Befintliga restauranger", R, PLANNED),
  ...outreach("restaurang_maps", "Restauranger (Google Maps)", R, "Skickas för hand från listan."),
  { id: "out-hantverkare-A", label: "Små hantverksbolag – mejl A", when: "Högst 60 per helgfri vardag, planeras under Utskick & uppföljning.", group: "utskick", sites: E, preview: { kind: "outreach", source: "hantverkare", step: "first", variant: "A" } },
  { id: "out-hantverkare-B", label: "Små hantverksbolag – mejl B", when: "Högst 60 per helgfri vardag, planeras under Utskick & uppföljning.", group: "utskick", sites: E, preview: { kind: "outreach", source: "hantverkare", step: "first", variant: "B" } },
  { id: "out-hantverkare-followup", label: "Små hantverksbolag – uppföljning", when: "Sju vardagar efter första mejlet, om mottagaren inte svarat nej tack eller registrerat sig.", group: "utskick", sites: E, preview: { kind: "outreach", source: "hantverkare", step: "followup" } },
  tpl("outreach-satisfaction", "Nöjda med er personalliggare?", BY_HAND, "utskick", B),
  tpl("nudge-new-registrant", "Ny registrering utan projekt", BY_HAND, "utskick", B),
  tpl("fordonsservice-outreach", "Personalliggare för fordonsservice", BY_HAND, "utskick", B),
  tpl("redovisningsbyra-outreach", "Redovisningsbyrå", BY_HAND, "utskick", B),
  tpl("bilverkstad-outreach", "Bilverkstäder", BY_HAND, "utskick", B),
  tpl("bilverkstad-reminder", "Bilverkstäder – påminnelse", BY_HAND, "utskick", B),

  tpl("admin-notification", "Notis om aktivering och betalning", "När ett projekt eller abonnemang startas eller betalas första gången.", "interna", ALL),
  tpl("error-alert", "Fellarm", "Vid kritiska fel, högst ett per feltyp och dygn.", "interna", ALL),
  tpl("bokio-revenue-share", "Kvartalsunderlag till Bokio", "En gång per kvartal.", "interna", B),
];

/** Mallar som medvetet står utanför förteckningen: Pizzaregistret visas inte i superadmin. */
export const MAIL_CATALOG_EXCLUDED = ["pizza-free-start", "pizza-payment-receipt"];

export function mailCatalogFor(site: AdminSite | "alla"): MailEntry[] {
  return site === "alla" ? MAIL_CATALOG : MAIL_CATALOG.filter((m) => m.sites.includes(site));
}

const SAMPLE_LEAD = {
  id: "exempel", cfar_nr: 1, name: "Exempelföretaget AB", company_name: "Exempelföretaget AB", org_nr: "5560000000", pe_org_nr: "5560000000",
  email: "info@exempel.se", phone: null, city: "Stockholm", kommun: "Stockholm", status: "kontaktad", invite_token: "exempel", sni: "43320", role: "KA",
  fastighet: "Exemplet 1", owner_name: "Exempelföretaget AB", title: "Nybyggnad av flerbostadshus", buyer: "Exempelkommunen",
};
/** Ämnesrad och text för ett utskicksmejl med påhittad mottagare, så som det skrivs i dag. */
export function outreachPreview(preview: Extract<MailPreview, { kind: "outreach" }>, now = new Date()): { subject: string; body: string } {
  const sent = now.toISOString();
  const raw = { ...SAMPLE_LEAD, is_baseline: preview.source === "restaurang_befintlig", outreach_variant: preview.variant ?? "A", contacted_at: sent, last_emailed_at: sent };
  const item = toLeadItem(preview.source, raw);
  return preview.step === "first" ? originalEmail(item) : followupEmail(item);
}
