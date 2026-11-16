import { useEffect, useMemo, useState } from "react";

// Cities grouped by Swedish region (län). Used to prioritize cities near the
// visitor when we can detect their region via IP geolocation.
// Alla svenska tätorter med fler än ~3 000 invånare (SCB tätortsstatistik).
const CITIES_BY_REGION: Record<string, string[]> = {
  Stockholm: [
    "Stockholm", "Södertälje", "Norrtälje", "Huddinge", "Handen", "Jordbro",
    "Vendelsö", "Tumba", "Tullinge", "Rönninge", "Södertälje", "Nykvarn",
    "Salem", "Botkyrka", "Älta", "Saltsjöbaden", "Fisksätra", "Boo",
    "Gustavsberg", "Ingarö", "Värmdö", "Tyresö", "Trollbäcken", "Vega",
    "Brandbergen", "Västerhaninge", "Nynäshamn", "Ösmo", "Sorunda",
    "Vallentuna", "Åkersberga", "Vaxholm", "Resarö", "Lidingö", "Solna",
    "Sundbyberg", "Bromma", "Sollentuna", "Rotebro", "Häggvik", "Viby",
    "Upplands Väsby", "Bollstanäs", "Rosersberg", "Märsta", "Sigtuna",
    "Arlandastad", "Knivsta", "Alsike", "Bålsta", "Kungsängen", "Bro",
    "Jakobsberg", "Kallhäll", "Barkarby", "Viksjö", "Skälby", "Täby",
    "Näsbypark", "Roslags-Näsby", "Arninge", "Djursholm", "Danderyd",
    "Enebyberg", "Stocksund",
  ],
  Uppsala: [
    "Uppsala", "Enköping", "Bålsta", "Tierp", "Östhammar", "Öregrund",
    "Alunda", "Björklinge", "Storvreta", "Bergsbrunna", "Almunge",
    "Skutskär", "Älvkarleby", "Örsundsbro", "Heby",
  ],
  Södermanland: [
    "Nyköping", "Eskilstuna", "Katrineholm", "Strängnäs", "Flen", "Oxelösund",
    "Torshälla", "Malmköping", "Vingåker", "Trosa", "Gnesta", "Mariefred",
    "Åkers styckebruk", "Stallarholmen", "Skogstorp", "Hälleforsnäs",
  ],
  Östergötland: [
    "Linköping", "Norrköping", "Motala", "Mjölby", "Finspång", "Söderköping",
    "Åtvidaberg", "Vadstena", "Boxholm", "Kisa", "Skänninge", "Ödeshög",
    "Valdemarsvik", "Ljungsbro", "Sturefors", "Vikingstad", "Berg",
    "Åby", "Skärblacka", "Kimstad", "Krokek", "Borensberg",
  ],
  Jönköping: [
    "Jönköping", "Huskvarna", "Värnamo", "Vetlanda", "Nässjö", "Sävsjö",
    "Eksjö", "Tranås", "Gislaved", "Anderstorp", "Gnosjö", "Aneby",
    "Vaggeryd", "Skillingaryd", "Mullsjö", "Habo", "Bankeryd", "Norrahammar",
    "Taberg", "Smålandsstenar", "Bodafors", "Landsbro",
  ],
  Kronoberg: [
    "Växjö", "Ljungby", "Älmhult", "Alvesta", "Tingsryd", "Markaryd",
    "Lessebo", "Lammhult", "Moheda", "Braås", "Rottne", "Ingelstad",
    "Åryd", "Hovmantorp", "Strömsnäsbruk",
  ],
  Kalmar: [
    "Kalmar", "Västervik", "Oskarshamn", "Nybro", "Vimmerby", "Hultsfred",
    "Mönsterås", "Emmaboda", "Torsås", "Borgholm", "Färjestaden", "Mörbylånga",
    "Rinkabyholm", "Smedby", "Lindsdal", "Påryd", "Blomstermåla", "Virserum",
    "Fagerhult", "Målilla",
  ],
  Gotland: ["Visby", "Slite", "Hemse", "Klintehamn", "Roma", "Fårösund"],
  Blekinge: [
    "Karlskrona", "Karlshamn", "Ronneby", "Sölvesborg", "Nättraby",
    "Rödeby", "Jämjö", "Kallinge", "Bräkne-Hoby", "Asarum", "Mörrum",
    "Svängsta", "Mjällby", "Hällevik",
  ],
  Skåne: [
    "Malmö", "Lund", "Helsingborg", "Kristianstad", "Landskrona", "Trelleborg",
    "Hässleholm", "Ängelholm", "Eslöv", "Ystad", "Höganäs", "Lomma", "Staffanstorp",
    "Bjuv", "Kävlinge", "Furulund", "Åstorp", "Bårslöv", "Åkarp", "Arlöv",
    "Åhus", "Bromölla", "Simrishamn", "Tomelilla", "Sjöbo", "Skurup",
    "Svalöv", "Klippan", "Perstorp", "Osby", "Broby", "Tyringe", "Vinslöv",
    "Hörby", "Höör", "Bjärred", "Löddeköpinge", "Södra Sandby", "Dalby",
    "Genarp", "Veberöd", "Torekov", "Båstad", "Förslöv", "Munka-Ljungby",
    "Örkelljunga", "Löberöd", "Hjärup", "Oxie", "Klågerup", "Anderslöv",
    "Höllviken", "Skanör med Falsterbo", "Vellinge", "Rydebäck", "Ödåkra",
    "Mörarp", "Ekeby", "Gantofta", "Kvidinge",
  ],
  Halland: [
    "Halmstad", "Varberg", "Kungsbacka", "Falkenberg", "Laholm", "Oskarström",
    "Getinge", "Åsa", "Frillesås", "Onsala", "Anneberg", "Vinberg", "Ullared",
    "Veinge", "Väröbacka", "Träslövsläge",
  ],
  "Västra Götaland": [
    "Göteborg", "Borås", "Trollhättan", "Uddevalla", "Skövde", "Lidköping",
    "Alingsås", "Vänersborg", "Mariestad", "Kungälv", "Mölnlycke", "Lerum",
    "Partille", "Kinna", "Ale", "Nödinge", "Nol", "Älvängen", "Surte",
    "Bohus", "Ytterby", "Kode", "Marstrand", "Stenungsund", "Stora Höga",
    "Tjörn", "Skärhamn", "Rönnäng", "Henån", "Ellös", "Orust", "Lysekil",
    "Fiskebäckskil", "Grundsund", "Kungshamn", "Hunnebostrand", "Bovallstrand",
    "Smögen", "Hovenäset", "Tanumshede", "Grebbestad", "Strömstad",
    "Fjällbacka", "Åmål", "Bengtsfors", "Färgelanda", "Mellerud", "Ed",
    "Töreboda", "Karlsborg", "Tibro", "Hjo", "Tidaholm", "Skara", "Vara",
    "Falköping", "Floby", "Herrljunga", "Vårgårda", "Bollebygd", "Fristad",
    "Sjömarken", "Sandared", "Dalsjöfors", "Viskafors", "Svenljunga",
    "Ulricehamn", "Tranemo", "Limmared", "Kinnahult", "Sätila", "Horred",
    "Ljungskile", "Munkedal", "Dingle", "Hunnebostrand", "Vargön", "Brålanda",
    "Torslanda", "Askim", "Kållered", "Lindome", "Hindås", "Landvetter",
    "Öjersjö", "Jonsered", "Grabo", "Floda", "Stenkullen", "Gråbo",
    "Sävedalen", "Hovås", "Billdal", "Kungsbacka", "Hisingen",
  ],
  Värmland: [
    "Karlstad", "Kristinehamn", "Arvika", "Säffle", "Filipstad", "Hagfors",
    "Sunne", "Torsby", "Munkfors", "Grums", "Forshaga", "Deje", "Skoghall",
    "Kil", "Charlottenberg", "Årjäng", "Storfors", "Vålberg", "Molkom",
    "Edane",
  ],
  Örebro: [
    "Örebro", "Karlskoga", "Kumla", "Lindesberg", "Hallsberg", "Askersund",
    "Nora", "Fjugesta", "Frövi", "Odensbacken", "Laxå", "Degerfors",
    "Hällefors", "Grythyttan", "Kopparberg", "Vintrosa", "Pålsboda",
    "Sköllersta", "Fellingsbro",
  ],
  Västmanland: [
    "Västerås", "Köping", "Sala", "Fagersta", "Arboga", "Hallstahammar",
    "Kolbäck", "Surahammar", "Ramnäs", "Virsbo", "Kungsör", "Norberg",
    "Skinnskatteberg", "Skultuna", "Tillberga", "Dingtuna", "Kolsva",
    "Möklinta",
  ],
  Dalarna: [
    "Falun", "Borlänge", "Avesta", "Mora", "Ludvika", "Hedemora", "Leksand",
    "Rättvik", "Malung", "Säter", "Smedjebacken", "Grycksbo", "Vansbro",
    "Orsa", "Insjön", "Djurås", "Gagnef", "Sollerön", "Älvdalen", "Särna",
    "Idre", "Grängesberg", "Fredriksberg", "Långshyttan", "Horndal",
    "Krylbo", "Skinnskatteberg", "Bjursås", "Sundborn", "Enviken",
    "Torsång", "Stora Skedvi",
  ],
  Gävleborg: [
    "Gävle", "Sandviken", "Hudiksvall", "Bollnäs", "Söderhamn", "Ljusdal",
    "Hofors", "Ockelbo", "Nordanstig", "Iggesund", "Delsbo", "Edsbyn",
    "Alfta", "Storvik", "Årsunda", "Järbo", "Bergby", "Bergsjö", "Näsviken",
    "Los", "Färila", "Arbrå", "Kilafors",
  ],
  Västernorrland: [
    "Sundsvall", "Örnsköldsvik", "Härnösand", "Sollefteå", "Kramfors",
    "Timrå", "Ånge", "Bjästa", "Husum", "Bredbyn", "Domsjö", "Nyland",
    "Bispgården", "Fränsta", "Stöde", "Matfors", "Kvissleby", "Njurunda",
    "Alnö", "Söråker", "Vivstavarv", "Bergeforsen", "Ramvik",
  ],
  Jämtland: [
    "Östersund", "Strömsund", "Sveg", "Krokom", "Åre", "Järpen", "Krokom",
    "Bräcke", "Hammarstrand", "Svenstavik", "Föllinge", "Hammerdal",
    "Duved", "Funäsdalen", "Lit", "Brunflo",
  ],
  Västerbotten: [
    "Umeå", "Skellefteå", "Lycksele", "Vännäs", "Robertsfors", "Nordmaling",
    "Vindeln", "Storuman", "Malå", "Sorsele", "Bureå", "Byske", "Ursviken",
    "Bjurholm", "Åsele", "Dorotea", "Hörnefors", "Holmsund", "Sävar",
    "Obbola", "Ånäset", "Boliden", "Kåge", "Norsjö",
  ],
  Norrbotten: [
    "Luleå", "Piteå", "Boden", "Kiruna", "Gällivare", "Malmberget", "Kalix",
    "Haparanda", "Övertorneå", "Överkalix", "Pajala", "Jokkmokk", "Arjeplog",
    "Arvidsjaur", "Älvsbyn", "Töre", "Karlsborg", "Morjärv", "Sävast",
    "Råneå", "Rosvik", "Öjebyn", "Hortlax", "Munksund", "Norrfjärden",
    "Bergnäset", "Gammelstad",
  ],
};

const ALL_CITIES = Array.from(new Set(Object.values(CITIES_BY_REGION).flat()));

// Neighboring regions to expand priority list when a region has few cities.
const NEIGHBORS: Record<string, string[]> = {
  Stockholm: ["Uppsala", "Södermanland", "Västmanland"],
  Uppsala: ["Stockholm", "Västmanland", "Gävleborg"],
  Södermanland: ["Stockholm", "Östergötland", "Örebro"],
  Östergötland: ["Södermanland", "Jönköping", "Örebro"],
  Jönköping: ["Östergötland", "Kronoberg", "Västra Götaland"],
  Kronoberg: ["Jönköping", "Kalmar", "Skåne", "Blekinge"],
  Kalmar: ["Kronoberg", "Blekinge", "Östergötland"],
  Gotland: ["Stockholm", "Kalmar"],
  Blekinge: ["Skåne", "Kronoberg", "Kalmar"],
  Skåne: ["Halland", "Blekinge", "Kronoberg"],
  Halland: ["Skåne", "Västra Götaland", "Kronoberg"],
  "Västra Götaland": ["Halland", "Värmland", "Jönköping", "Örebro"],
  Värmland: ["Västra Götaland", "Örebro", "Dalarna"],
  Örebro: ["Västmanland", "Värmland", "Östergötland", "Dalarna"],
  Västmanland: ["Stockholm", "Uppsala", "Örebro", "Dalarna"],
  Dalarna: ["Gävleborg", "Västmanland", "Värmland", "Jämtland"],
  Gävleborg: ["Dalarna", "Uppsala", "Västernorrland"],
  Västernorrland: ["Gävleborg", "Jämtland", "Västerbotten"],
  Jämtland: ["Västernorrland", "Dalarna", "Västerbotten"],
  Västerbotten: ["Västernorrland", "Norrbotten", "Jämtland"],
  Norrbotten: ["Västerbotten"],
};

// Normalize ipapi region name to our keys. Examples returned by services:
// "Stockholm County", "Skåne County", "Vastra Gotaland", "Västra Götalands län".
function normalizeRegion(raw?: string | null): string | null {
  if (!raw) return null;
  const s = raw
    .toLowerCase()
    .replace(/ (county|län|lan)$/i, "")
    .replace(/s$/, "") // "västra götalands" -> "västra götaland"
    .trim();
  const map: Record<string, string> = {
    "stockholm": "Stockholm",
    "uppsala": "Uppsala",
    "södermanland": "Södermanland",
    "sodermanland": "Södermanland",
    "östergötland": "Östergötland",
    "ostergotland": "Östergötland",
    "jönköping": "Jönköping",
    "jonkoping": "Jönköping",
    "kronoberg": "Kronoberg",
    "kalmar": "Kalmar",
    "gotland": "Gotland",
    "blekinge": "Blekinge",
    "skåne": "Skåne",
    "skane": "Skåne",
    "scania": "Skåne",
    "halland": "Halland",
    "västra götaland": "Västra Götaland",
    "vastra gotaland": "Västra Götaland",
    "värmland": "Värmland",
    "varmland": "Värmland",
    "örebro": "Örebro",
    "orebro": "Örebro",
    "västmanland": "Västmanland",
    "vastmanland": "Västmanland",
    "dalarna": "Dalarna",
    "dalarnas": "Dalarna",
    "gävleborg": "Gävleborg",
    "gavleborg": "Gävleborg",
    "västernorrland": "Västernorrland",
    "vasternorrland": "Västernorrland",
    "jämtland": "Jämtland",
    "jamtland": "Jämtland",
    "jämtlands": "Jämtland",
    "västerbotten": "Västerbotten",
    "vasterbotten": "Västerbotten",
    "norrbotten": "Norrbotten",
  };
  return map[s] ?? null;
}

function regionOfCity(city?: string | null): string | null {
  const c = city?.trim().toLowerCase();
  if (!c) return null;
  for (const [r, list] of Object.entries(CITIES_BY_REGION)) {
    if (list.some((x) => x.toLowerCase() === c)) return r;
  }
  return null;
}

function buildOrder(region: string | null, first?: string | null): string[] {
  const base = buildOrderInner(region);
  const f = first?.trim().toLowerCase();
  const hit = f ? base.find((c) => c.toLowerCase() === f) : undefined;
  return hit ? [hit, ...base.filter((c) => c !== hit)] : base;
}

function buildOrderInner(region: string | null): string[] {
  if (!region || !CITIES_BY_REGION[region]) return ALL_CITIES;
  const seen = new Set<string>();
  const priority: string[] = [];
  const push = (arr: string[]) => {
    for (const c of arr) {
      if (!seen.has(c)) {
        seen.add(c);
        priority.push(c);
      }
    }
  };
  push(CITIES_BY_REGION[region]);
  for (const n of NEIGHBORS[region] ?? []) push(CITIES_BY_REGION[n] ?? []);
  // Take at least 10 nearby before mixing rest
  const rest = ALL_CITIES.filter((c) => !seen.has(c));
  return [...priority, ...rest];
}

export function SwedishCityTicker({ prefix = "Aktiva projekt i", nearCity }: { prefix?: string; nearCity?: string | null } = {}) {
  const cityRegion = regionOfCity(nearCity);
  const [region, setRegion] = useState<string | null>(cityRegion);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (cityRegion) { setRegion(cityRegion); return; }
    let cancelled = false;
    // Free, no-key IP geolocation. Fails silently -> fallback to default order.
    fetch("https://ipapi.co/json/")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (data.country_code && data.country_code !== "SE") return;
        setRegion(normalizeRegion(data.region));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [cityRegion]);

  const cities = useMemo(() => buildOrder(region, cityRegion ? nearCity : null), [region, cityRegion, nearCity]);

  useEffect(() => {
    setIndex(0);
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % cities.length);
    }, 1500);
    return () => clearInterval(id);
  }, [cities]);

  return (
    <div className="inline-flex items-center text-xs text-muted-foreground">
      <span>{prefix}&nbsp;</span>
      <span key={index} className="font-medium text-primary animate-pulse whitespace-nowrap">
        {cities[index]}
      </span>
    </div>
  );
}
