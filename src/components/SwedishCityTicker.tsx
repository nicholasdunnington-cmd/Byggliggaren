import { useEffect, useMemo, useState } from "react";

// Cities grouped by Swedish region (län). Used to prioritize cities near the
// visitor when we can detect their region via IP geolocation.
const CITIES_BY_REGION: Record<string, string[]> = {
  Stockholm: [
    "Stockholm", "Vallentuna", "Nynäshamn", "Lidingö", "Ekerö", "Åkersberga",
    "Kungsängen", "Märsta", "Sigtuna", "Tyresö", "Sollentuna", "Täby",
    "Södertälje", "Jakobsberg", "Norrtälje", "Huddinge",
  ],
  Uppsala: ["Uppsala", "Enköping", "Östhammar", "Bålsta"],
  Södermanland: ["Nyköping", "Eskilstuna", "Katrineholm", "Strängnäs"],
  Östergötland: ["Linköping", "Norrköping", "Motala", "Mjölby"],
  Jönköping: ["Jönköping", "Värnamo", "Vetlanda", "Nässjö", "Sävsjö", "Huskvarna"],
  Kronoberg: ["Växjö"],
  Kalmar: ["Kalmar", "Nybro", "Oskarshamn"],
  Gotland: ["Visby"],
  Blekinge: ["Karlskrona", "Ronneby"],
  Skåne: [
    "Malmö", "Lund", "Helsingborg", "Kristianstad", "Trelleborg", "Eslöv",
    "Klippan", "Landskrona", "Hässleholm", "Ystad", "Ängelholm", "Åstorp",
    "Åkarp",
  ],
  Halland: ["Halmstad", "Varberg", "Kungsbacka", "Falkenberg", "Laholm", "Oskarström"],
  "Västra Götaland": [
    "Göteborg", "Borås", "Trollhättan", "Alingsås", "Vänersborg", "Uddevalla",
    "Kinna", "Mölnlycke", "Kungälv", "Lerum", "Partille", "Skövde", "Mariestad",
  ],
  Värmland: ["Karlstad", "Arvika", "Kristinehamn"],
  Örebro: ["Örebro", "Lindesberg", "Nora", "Karlskoga"],
  Västmanland: ["Västerås", "Hallstahammar", "Köping", "Fagersta"],
  Dalarna: ["Falun", "Hedemora"],
  Gävleborg: ["Gävle", "Sandviken", "Söderhamn", "Bollnäs"],
  Västernorrland: ["Sundsvall", "Örnsköldsvik", "Kramfors", "Ånge"],
  Jämtland: ["Östersund"],
  Västerbotten: ["Umeå", "Skellefteå"],
  Norrbotten: ["Luleå", "Kiruna", "Gällivare"],
};

const ALL_CITIES = Object.values(CITIES_BY_REGION).flat();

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

function buildOrder(region: string | null): string[] {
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

export function SwedishCityTicker() {
  const [region, setRegion] = useState<string | null>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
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
  }, []);

  const cities = useMemo(() => buildOrder(region), [region]);

  useEffect(() => {
    setIndex(0);
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % cities.length);
    }, 1500);
    return () => clearInterval(id);
  }, [cities]);

  return (
    <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span>Aktiva projekt i</span>
      <span key={index} className="font-medium text-primary animate-pulse">
        {cities[index]}
      </span>
    </div>
  );
}
