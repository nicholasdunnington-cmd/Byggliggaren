import { withMailSender } from "./mail-sender-person";
import { outreachMediaLines } from "./outreach-media";
/** Browser-safe helpers for building-permit leads (Admin → Bygglov). */
import { SENDER_LEGAL_LINE } from "./sender-identity";
import { niceCase } from "./scb-restaurants";
import { ADDON_MAIL_LINE } from "./construction-addon";

export type PermitKommun = { code: string; name: string; slug: string; domain: string };

/** Alla Sveriges 290 kommuner; de 130 största först (SCB folkmängd 2024). `slug` = bygglov.se (Håbo heter habo-1 där, Habo heter habo), `domain` = kommunens webbplats. */
export const PERMIT_KOMMUNER: PermitKommun[] = [
  ["0180", "Stockholm", "stockholm"], ["1480", "Göteborg", "goteborg"], ["1280", "Malmö", "malmo"], ["0380", "Uppsala", "uppsala"],
  ["0580", "Linköping", "linkoping"], ["1880", "Örebro", "orebro"], ["1980", "Västerås", "vasteras"], ["1283", "Helsingborg", "helsingborg"],
  ["0581", "Norrköping", "norrkoping"], ["0680", "Jönköping", "jonkoping"], ["2480", "Umeå", "umea"], ["1281", "Lund", "lund"],
  ["0126", "Huddinge", "huddinge"], ["1490", "Borås", "boras"], ["0182", "Nacka", "nacka"], ["0484", "Eskilstuna", "eskilstuna"],
  ["2180", "Gävle", "gavle"], ["1380", "Halmstad", "halmstad"], ["0181", "Södertälje", "sodertalje"], ["0127", "Botkyrka", "botkyrka"],
  ["2281", "Sundsvall", "sundsvall"], ["0136", "Haninge", "haninge"], ["0780", "Växjö", "vaxjo"], ["1384", "Kungsbacka", "kungsbacka"],
  ["1780", "Karlstad", "karlstad"], ["0184", "Solna", "solna"], ["0123", "Järfälla", "jarfalla"], ["0160", "Täby", "taby"],
  ["0163", "Sollentuna", "sollentuna"], ["1290", "Kristianstad", "kristianstad"], ["2580", "Luleå", "lulea"], ["2482", "Skellefteå", "skelleftea"],
  ["2380", "Östersund", "ostersund"], ["1481", "Mölndal", "molndal"], ["0188", "Norrtälje", "norrtalje"], ["1383", "Varberg", "varberg"],
  ["1488", "Trollhättan", "trollhattan"], ["2081", "Borlänge", "borlange"], ["0880", "Kalmar", "kalmar"], ["1080", "Karlskrona", "karlskrona"],
  ["0980", "Gotland", "gotland"], ["2080", "Falun", "falun"], ["0480", "Nyköping", "nykoping"], ["1496", "Skövde", "skovde"],
  ["1485", "Uddevalla", "uddevalla"], ["2284", "Örnsköldsvik", "ornskoldsvik"], ["1293", "Hässleholm", "hassleholm"], ["0138", "Tyresö", "tyreso"],
  ["0191", "Sigtuna", "sigtuna"], ["0114", "Upplands Väsby", "upplands-vasby"],
  // Kommun 51–80
  ["0183", "Sundbyberg", "sundbyberg"], ["0186", "Lidingö", "lidingo"], ["0117", "Österåker", "osteraker"], ["0120", "Värmdö", "varmdo"],
  ["1482", "Kungälv", "kungalv"], ["1287", "Trelleborg", "trelleborg"], ["0381", "Enköping", "enkoping"], ["1382", "Falkenberg", "falkenberg"],
  ["1282", "Landskrona", "landskrona"], ["0583", "Motala", "motala"], ["1292", "Ängelholm", "angelholm", "engelholm.se"], ["1441", "Lerum", "lerum"],
  ["2581", "Piteå", "pitea"], ["1489", "Alingsås", "alingsas"], ["1494", "Lidköping", "lidkoping"], ["1402", "Partille", "partille"],
  ["2181", "Sandviken", "sandviken"], ["1401", "Härryda", "harryda"], ["0486", "Strängnäs", "strangnas"], ["1233", "Vellinge", "vellinge"],
  ["2184", "Hudiksvall", "hudiksvall"], ["0883", "Västervik", "vastervik"], ["1285", "Eslöv", "eslov"], ["0115", "Vallentuna", "vallentuna"],
  ["0683", "Värnamo", "varnamo"], ["0483", "Katrineholm", "katrineholm"], ["1463", "Mark", "mark"], ["0162", "Danderyd", "danderyd"],
  ["1440", "Ale", "ale"], ["1261", "Kävlinge", "kavlinge"],
  // Kommun 81–130 enligt SCB 2024 (plus Vänersborg, Upplands-Bro och Falköping som låg före Ale/Kävlinge/Danderyd)
  ["1487", "Vänersborg", "vanersborg"], ["0139", "Upplands-Bro", "upplands-bro", "upplands-bro.se"], ["1499", "Falköping", "falkoping"], ["1286", "Ystad", "ystad"],
  ["1082", "Karlshamn", "karlshamn"], ["0682", "Nässjö", "nassjo"], ["0192", "Nynäshamn", "nynashamn"], ["1883", "Karlskoga", "karlskoga"],
  ["0662", "Gislaved", "gislaved"], ["0125", "Ekerö", "ekero"], ["1081", "Ronneby", "ronneby"], ["0586", "Mjölby", "mjolby"],
  ["1284", "Höganäs", "hoganas"], ["0781", "Ljungby", "ljungby"], ["2582", "Boden", "boden"], ["1415", "Stenungsund", "stenungsund"],
  ["0685", "Vetlanda", "vetlanda"], ["1230", "Staffanstorp", "staffanstorp"], ["0882", "Oskarshamn", "oskarshamn"], ["2085", "Ludvika", "ludvika"],
  ["1381", "Laholm", "laholm"], ["2183", "Bollnäs", "bollnas"], ["1983", "Köping", "koping"], ["1784", "Arvika", "arvika"],
  ["1491", "Ulricehamn", "ulricehamn"], ["1262", "Lomma", "lomma"], ["1493", "Mariestad", "mariestad"], ["2182", "Söderhamn", "soderhamn"],
  ["2280", "Härnösand", "harnosand"], ["1781", "Kristinehamn", "kristinehamn"], ["1263", "Svedala", "svedala"], ["1885", "Lindesberg", "lindesberg"],
  ["0305", "Håbo", "habo-1", "habo.se"], ["1981", "Sala", "sala"], ["1881", "Kumla", "kumla"], ["2584", "Kiruna", "kiruna"],
  ["2084", "Avesta", "avesta"], ["0382", "Östhammar", "osthammar"], ["0562", "Finspång", "finspang"], ["0330", "Knivsta", "knivsta"],
  ["0360", "Tierp", "tierp"], ["2062", "Mora", "mora"], ["1231", "Burlöv", "burlov"], ["0881", "Nybro", "nybro"],
  ["0764", "Alvesta", "alvesta"], ["1265", "Sjöbo", "sjobo"], ["1291", "Simrishamn", "simrishamn"], ["1495", "Skara", "skara"],
  ["0687", "Tranås", "tranas"], ["2161", "Ljusdal", "ljusdal"],
  // Övriga 160 kommuner i kommunkodsordning – nu ingår alla Sveriges 290 kommuner
  ["0128", "Salem", "salem"], ["0140", "Nykvarn", "nykvarn"], ["0187", "Vaxholm", "vaxholm"], ["0319", "Älvkarleby", "alvkarleby"],
  ["0331", "Heby", "heby"], ["0428", "Vingåker", "vingaker"], ["0461", "Gnesta", "gnesta"], ["0481", "Oxelösund", "oxelosund"],
  ["0482", "Flen", "flen"], ["0488", "Trosa", "trosa"], ["0509", "Ödeshög", "odeshog"], ["0512", "Ydre", "ydre"],
  ["0513", "Kinda", "kinda"], ["0560", "Boxholm", "boxholm"], ["0561", "Åtvidaberg", "atvidaberg"], ["0563", "Valdemarsvik", "valdemarsvik"],
  ["0582", "Söderköping", "soderkoping"], ["0584", "Vadstena", "vadstena"], ["0604", "Aneby", "aneby"], ["0617", "Gnosjö", "gnosjo"],
  ["0642", "Mullsjö", "mullsjo"], ["0643", "Habo", "habo", "habokommun.se"], ["0665", "Vaggeryd", "vaggeryd"], ["0684", "Sävsjö", "savsjo"],
  ["0686", "Eksjö", "eksjo"], ["0760", "Uppvidinge", "uppvidinge"], ["0761", "Lessebo", "lessebo"], ["0763", "Tingsryd", "tingsryd"],
  ["0765", "Älmhult", "almhult"], ["0767", "Markaryd", "markaryd"], ["0821", "Högsby", "hogsby"], ["0834", "Torsås", "torsas"],
  ["0840", "Mörbylånga", "morbylanga"], ["0860", "Hultsfred", "hultsfred"], ["0861", "Mönsterås", "monsteras"], ["0862", "Emmaboda", "emmaboda"],
  ["0884", "Vimmerby", "vimmerby"], ["0885", "Borgholm", "borgholm"], ["1060", "Olofström", "olofstrom"], ["1083", "Sölvesborg", "solvesborg"],
  ["1214", "Svalöv", "svalov"], ["1256", "Östra Göinge", "ostra-goinge"], ["1257", "Örkelljunga", "orkelljunga"], ["1260", "Bjuv", "bjuv"],
  ["1264", "Skurup", "skurup"], ["1266", "Hörby", "horby"], ["1267", "Höör", "hoor"], ["1270", "Tomelilla", "tomelilla"],
  ["1272", "Bromölla", "bromolla"], ["1273", "Osby", "osby"], ["1275", "Perstorp", "perstorp"], ["1276", "Klippan", "klippan"],
  ["1277", "Åstorp", "astorp"], ["1278", "Båstad", "bastad"], ["1315", "Hylte", "hylte"], ["1407", "Öckerö", "ockero"],
  ["1419", "Tjörn", "tjorn"], ["1421", "Orust", "orust"], ["1427", "Sotenäs", "sotenas"], ["1430", "Munkedal", "munkedal"],
  ["1435", "Tanum", "tanum"], ["1438", "Dals-Ed", "dals-ed"], ["1439", "Färgelanda", "fargelanda"], ["1442", "Vårgårda", "vargarda"],
  ["1443", "Bollebygd", "bollebygd"], ["1444", "Grästorp", "grastorp"], ["1445", "Essunga", "essunga"], ["1446", "Karlsborg", "karlsborg"],
  ["1447", "Gullspång", "gullspang"], ["1452", "Tranemo", "tranemo"], ["1460", "Bengtsfors", "bengtsfors"], ["1461", "Mellerud", "mellerud"],
  ["1462", "Lilla Edet", "lilla-edet"], ["1465", "Svenljunga", "svenljunga"], ["1466", "Herrljunga", "herrljunga"], ["1470", "Vara", "vara"],
  ["1471", "Götene", "gotene"], ["1472", "Tibro", "tibro"], ["1473", "Töreboda", "toreboda"], ["1484", "Lysekil", "lysekil"],
  ["1486", "Strömstad", "stromstad"], ["1492", "Åmål", "amal"], ["1497", "Hjo", "hjo"], ["1498", "Tidaholm", "tidaholm"],
  ["1715", "Kil", "kil"], ["1730", "Eda", "eda"], ["1737", "Torsby", "torsby"], ["1760", "Storfors", "storfors"],
  ["1761", "Hammarö", "hammaro"], ["1762", "Munkfors", "munkfors"], ["1763", "Forshaga", "forshaga"], ["1764", "Grums", "grums"],
  ["1765", "Årjäng", "arjang"], ["1766", "Sunne", "sunne"], ["1782", "Filipstad", "filipstad"], ["1783", "Hagfors", "hagfors"],
  ["1785", "Säffle", "saffle"], ["1814", "Lekeberg", "lekeberg"], ["1860", "Laxå", "laxa"], ["1861", "Hallsberg", "hallsberg"],
  ["1862", "Degerfors", "degerfors"], ["1863", "Hällefors", "hallefors"], ["1864", "Ljusnarsberg", "ljusnarsberg"], ["1882", "Askersund", "askersund"],
  ["1884", "Nora", "nora"], ["1904", "Skinnskatteberg", "skinnskatteberg"], ["1907", "Surahammar", "surahammar"], ["1960", "Kungsör", "kungsor"],
  ["1961", "Hallstahammar", "hallstahammar"], ["1962", "Norberg", "norberg"], ["1982", "Fagersta", "fagersta"], ["1984", "Arboga", "arboga"],
  ["2021", "Vansbro", "vansbro"], ["2023", "Malung-Sälen", "malung-salen", "malung-salen.se"], ["2026", "Gagnef", "gagnef"], ["2029", "Leksand", "leksand"],
  ["2031", "Rättvik", "rattvik"], ["2034", "Orsa", "orsa"], ["2039", "Älvdalen", "alvdalen"], ["2061", "Smedjebacken", "smedjebacken"],
  ["2082", "Säter", "sater"], ["2083", "Hedemora", "hedemora"], ["2101", "Ockelbo", "ockelbo"], ["2104", "Hofors", "hofors"],
  ["2121", "Ovanåker", "ovanaker"], ["2132", "Nordanstig", "nordanstig"], ["2260", "Ånge", "ange"], ["2262", "Timrå", "timra"],
  ["2282", "Kramfors", "kramfors"], ["2283", "Sollefteå", "solleftea"], ["2303", "Ragunda", "ragunda"], ["2305", "Bräcke", "bracke"],
  ["2309", "Krokom", "krokom"], ["2313", "Strömsund", "stromsund"], ["2321", "Åre", "are"], ["2326", "Berg", "berg"],
  ["2361", "Härjedalen", "harjedalen", "herjedalen.se"], ["2401", "Nordmaling", "nordmaling"], ["2403", "Bjurholm", "bjurholm"], ["2404", "Vindeln", "vindeln"],
  ["2409", "Robertsfors", "robertsfors"], ["2417", "Norsjö", "norsjo"], ["2418", "Malå", "mala"], ["2421", "Storuman", "storuman"],
  ["2422", "Sorsele", "sorsele"], ["2425", "Dorotea", "dorotea"], ["2460", "Vännäs", "vannas"], ["2462", "Vilhelmina", "vilhelmina"],
  ["2463", "Åsele", "asele"], ["2481", "Lycksele", "lycksele"], ["2505", "Arvidsjaur", "arvidsjaur"], ["2506", "Arjeplog", "arjeplog"],
  ["2510", "Jokkmokk", "jokkmokk"], ["2513", "Överkalix", "overkalix"], ["2514", "Kalix", "kalix"], ["2518", "Övertorneå", "overtornea"],
  ["2521", "Pajala", "pajala"], ["2523", "Gällivare", "gallivare"], ["2560", "Älvsbyn", "alvsbyn"], ["2583", "Haparanda", "haparanda"],
].map(([code, name, slug, domain]) => ({ code, name, slug, domain: domain ?? `${slug.replace(/-/g, "")}.se` }));

export const LAN_NAMES: Record<string, string> = {
  "01": "Stockholms län", "03": "Uppsala län", "04": "Södermanlands län", "05": "Östergötlands län", "06": "Jönköpings län",
  "07": "Kronobergs län", "08": "Kalmar län", "09": "Gotlands län", "10": "Blekinge län", "12": "Skåne län", "13": "Hallands län",
  "14": "Västra Götalands län", "17": "Värmlands län", "18": "Örebro län", "19": "Västmanlands län", "20": "Dalarnas län",
  "21": "Gävleborgs län", "22": "Västernorrlands län", "23": "Jämtlands län", "24": "Västerbottens län", "25": "Norrbottens län",
};
export const lanOf = (kommunCode: string) => kommunCode.slice(0, 2);
/** Län som har minst en av kommunerna, i nummerordning. */
export const PERMIT_LAN = [...new Set(PERMIT_KOMMUNER.map((k) => lanOf(k.code)))].sort();
export const kommunerInLan = (lan: string | "alla") => (lan === "alla" ? PERMIT_KOMMUNER : PERMIT_KOMMUNER.filter((k) => lanOf(k.code) === lan));

export const PERMIT_CATEGORIES = {
  lager: "Lager & logistik",
  industri: "Industri & produktion",
  verkstad: "Verkstad",
  flerbostadshus: "Flerbostadshus",
  lagenheter: "Nya lägenheter",
  kontor: "Kontor & företagshus",
  handel: "Handel & kommersiella lokaler",
  samhall: "Skola, vård & omsorg",
  hotell: "Hotell & besöksnäring",
  idrott: "Idrott & träningsanläggningar",
  grupphus: "Radhus, parhus & grupphusprojekt",
} as const;
export type PermitCategory = keyof typeof PERMIT_CATEGORIES;

const NEW_BUILD = /nybyggnad|uppförande|nyetablering/i;
const EXTENSION = /tillbyggnad/i;
const EXCLUDE = /tidsbegränsat|fritidshus|attefall|byggbod|bodetablering|skylt|solcell|eldstad|transformator|nätstation|rivning av|carport|förråd(?!s?byggnad)|plank|mur\b|parkeringsplats/i;
const PRIVATE_HOUSE = /enbostadshus|villa/i;

/** Grupphus kräver uttrycklig projektform eller flera hus, aldrig ett enstaka privat hus. */
function isGroupHousing(text: string) {
  if (/gruppbyggda\s+(?:småhus|enbostadshus)|grupphus(?:projekt|område)?|radhus(?:projekt|område)|parhus(?:projekt|område)/.test(text)) return true;
  return [...text.matchAll(/\b(\d+)\s+(?:st\.?\s+)?(?:radhus|parhus|småhus|enbostadshus|villor)\b/g)]
    .some((match) => Number(match[1]) >= 2);
}

/** Avgör om ett bygglov hör till de yrkesmässiga projekttyperna vi söker; annars null. */
export function classifyPermit(text: string): PermitCategory | null {
  const t = text.toLowerCase();
  if (EXCLUDE.test(t)) return null;
  const isNew = NEW_BUILD.test(t);
  const groupHousing = isGroupHousing(t);
  if (PRIVATE_HOUSE.test(t) && !groupHousing) return null;
  if (groupHousing) return isNew ? "grupphus" : null;
  const commercialOk = isNew || EXTENSION.test(t);
  if (/flerbostadshus|bostadshus med \d+ lägenheter/.test(t)) return isNew ? "flerbostadshus" : null;
  if (/lägenhet/.test(t) && (isNew || /ändrad användning|inredning av/.test(t))) return "lagenheter";
  if (!commercialOk) return null;
  if (/lager|logistik|terminal/.test(t)) return "lager";
  if (/industri|produktion|fabrik/.test(t)) return "industri";
  if (/verkstad/.test(t)) return "verkstad";
  if (/kontor|företagshus|företagscenter/.test(t)) return "kontor";
  if (/handel|butik|varuhus|kommersiell[a]? lokal|restaurang|snabbmat/.test(t)) return "handel";
  if (/förskola|skola|äldreboende|vård|omsorg|lss[- ]?boende|sjukhus/.test(t)) return "samhall";
  if (/hotell|konferens|vandrarhem/.test(t)) return "hotell";
  if (/idrott|sporthall|träningscenter|träningsanläggning|gym\b|padel|rackethall|ridhus/.test(t)) return "idrott";
  return null;
}

const digits = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "");
/** 10 siffror, normaliserat (SCB:s 12-siffriga PeOrgNr kortas). */
export function normalizeOrgNr(v: string | null | undefined): string | null {
  const d = digits(v);
  const ten = d.length === 12 ? d.slice(2) : d;
  return ten.length === 10 ? ten : null;
}
/** Juridisk person: tredje siffran är minst 2 (personnummer har månad 01–12 där). Enskilda firmor räknas som privatpersoner. */
export function isJuridiskPerson(orgNr: string | null | undefined) {
  const d = normalizeOrgNr(orgNr);
  return !!d && Number(d[2]) >= 2;
}
export const formatOrg10 = (d: string | null) => (d && d.length === 10 ? `${d.slice(0, 6)}-${d.slice(6)}` : d ?? "");

const LARGE_CONTRACTORS = /\b(skanska|peab|ncc|jm|veidekke|serneke|svevia|bonava|wästbygg|zengun|implenia)\b/i;
/** SCB storleksklass 9 = 500–999 anställda. */
export const LARGE_SIZE_CLASS = 9;
export function isLargeContractor(name: string | null | undefined, sizeClass?: number | null) {
  return LARGE_CONTRACTORS.test(name ?? "") || (sizeClass ?? 0) >= LARGE_SIZE_CLASS;
}

const companyKey = (v: string) => v.toLowerCase()
  .replace(/\b(aktiebolag|ab|publ|hb|kb|handelsbolag|kommanditbolag|ekonomisk förening|bostadsrättsförening|brf)\b/g, " ")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** Samma bolag? Skyddar mot att ett org.nr från sökresultaten hör till ett annat bolag. */
export function sameCompany(a: string | null | undefined, b: string | null | undefined) {
  const x = companyKey(a ?? ""), y = companyKey(b ?? "");
  if (!x || !y) return false;
  return x === y || (x.length >= 4 && y.includes(x)) || (y.length >= 4 && x.includes(y));
}

/** Tidigaste datum som räknas som "senaste N dagarna" (YYYY-MM-DD). */
export function permitCutoff(days: number, now = new Date()) {
  return new Date(now.getTime() - days * 86400000).toISOString().slice(0, 10);
}

export const PERMIT_BUDGETS_USD = [1, 2, 3, 5] as const;
export const PERMIT_MAX_BUDGET_USD = 5;
/** Apifys lägsta tillåtna kostnadstak per körning. */
export const APIFY_MIN_RUN_USD = 0.5;
/** Uppskattad kostnad per Google-sökning, används för att begränsa antalet sökningar inom taket. */
export const COST_PER_QUERY_USD = 0.006;
export function maxQueriesWithin(remainingUsd: number, cap: number) {
  if (remainingUsd < APIFY_MIN_RUN_USD) return 0;
  return Math.max(0, Math.min(cap, Math.floor(remainingUsd / COST_PER_QUERY_USD)));
}

/** Samma som den gemensamma uppföljningslistan (LEAD_FOLLOWUP_DAYS). */
export const PERMIT_FOLLOW_UP_DAYS = 7;
export const PERMIT_SIGNUP_URL = "https://byggliggaren.com";
export function permitStartUrl(token: string | null | undefined) {
  return token && /^[0-9a-f]{32}$/.test(token) ? `${PERMIT_SIGNUP_URL}/bygglov-start?t=${token}` : PERMIT_SIGNUP_URL;
}
export function followUpDate(contactedAt: Date) {
  return new Date(contactedAt.getTime() + PERMIT_FOLLOW_UP_DAYS * 86400000).toISOString().slice(0, 10);
}

export type PermitMailRow = { contacted_at?: string | null; fastighet: string; kommun: string; title: string; owner_name: string | null; invite_token?: string | null };
export const projectNameOf = (fastighet: string) => niceCase(fastighet);

export function permitEmail(r: PermitMailRow) {
  const f = projectNameOf(r.fastighet);
  const company = niceCase(r.owner_name) || "er";
  const what = r.title.replace(/^bygglov för\s+/i, "").replace(/\.$/, "").toLowerCase();
  return {
    subject: `Bygglovet för ${f} – inför upphandlingen`,
    body: [
      "Hej!",
      "",
      `Grattis till det beviljade bygglovet för ${f} i ${r.kommun} (${what}).`,
      "",
      "Inför upphandling och byggstart vill jag tipsa om en punkt som ofta hamnar sent på listan: när arbetet drar igång ska byggarbetsplatsen anmälas till Skatteverket, och som byggherre ansvarar ni för att det finns en elektronisk personalliggare från första dagen (gäller byggen över fyra prisbasbelopp).",
      "",
      "Ett enkelt sätt är att redan nu skriva in i förfrågningsunderlaget vilken personalliggare entreprenörerna ska checka in i. Då är kravet tydligt för alla från start.",
      "",
      "Byggliggaren är en svensk digital personalliggare som möter Skatteverkets krav. Hantverkarna checkar in med mobilen via en QR-kod på bygget och ni ser direkt vilka som är på plats.",
      "",
      `Jag har förberett projektet ${f} åt ${company}:`,
      permitStartUrl(r.invite_token),
      "",
      "Det kostar 299 kr/mån exkl. moms per projekt, utan bindningstid. Ni kan lägga upp projektet redan nu – månadsavgiften räknas från byggstarten.",
      "",
      ADDON_MAIL_LINE,
      "",
      ...outreachMediaLines("byggliggaren"),
      "Vänliga hälsningar,",
      "Thomas",
      "Byggliggaren",
      "info@byggliggaren.com", SENDER_LEGAL_LINE,
      "",
      "Vill ni inte ha fler tips från mig? Svara bara \"nej tack\".",
    ].join("\n"),
  };
}

export function permitFollowUpEmail(r: PermitMailRow) {
  return withMailSender(permitFollowUpEmailDraft(r), r.contacted_at ?? "unknown");
}
function permitFollowUpEmailDraft(r: PermitMailRow) {
  const f = projectNameOf(r.fastighet);
  return {
    subject: `Byggstart för ${f}?`,
    body: [
      "Hej igen!",
      "",
      `Jag hörde av mig när bygglovet för ${f} i ${r.kommun} beviljades. Närmar ni er byggstart?`,
      "",
      "Kom ihåg att anmäla byggarbetsplatsen till Skatteverket och ha personalliggaren på plats innan första arbetsdagen. Projektet ligger kvar förberett hos oss:",
      permitStartUrl(r.invite_token),
      "",
      ...outreachMediaLines("byggliggaren"),
      "Vänliga hälsningar,",
      "Thomas, Byggliggaren",
      SENDER_LEGAL_LINE,
      "",
      "Vill ni inte ha fler tips från mig? Svara bara \"nej tack\".",
    ].join("\n"),
  };
}
