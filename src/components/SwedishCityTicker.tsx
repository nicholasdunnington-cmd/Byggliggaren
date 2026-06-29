import { useEffect, useState } from "react";

const CITIES = [
  "Vallentuna", "Örebro", "Mjölby", "Laholm", "Malmö", "Nynäshamn", "Östhammar", "Luleå", "Helsingborg", "Åstorp",
  "Ronneby", "Hedemora", "Kristianstad", "Sundsvall", "Hallstahammar", "Halmstad", "Trelleborg", "Ånge", "Lindesberg", "Falkenberg",
  "Uppsala", "Lidingö", "Ekerö", "Linköping", "Trollhättan", "Alingsås", "Åkarp", "Vetlanda", "Vänersborg", "Åkersberga",
  "Eslöv", "Sandviken", "Nässjö", "Eskilstuna", "Uddevalla", "Klippan", "Kinna", "Kungsängen", "Märsta", "Norrköping",
  "Örnsköldsvik", "Kramfors", "Kungsbacka", "Nyköping", "Västerås", "Kalmar", "Mölnlycke", "Enköping", "Östersund", "Sigtuna",
  "Söderhamn", "Karlstad", "Sävsjö", "Partille", "Nora", "Lerum", "Bålsta", "Katrineholm", "Varberg", "Jakobsberg",
  "Växjö", "Karlskrona", "Skellefteå", "Umeå", "Kungälv", "Jönköping", "Bollnäs", "Ängelholm", "Mariestad", "Motala",
  "Landskrona", "Tyresö", "Falun", "Fagersta", "Oskarström", "Göteborg", "Sollentuna", "Gävle", "Hässleholm", "Borås",
  "Lund", "Kristinehamn", "Stockholm", "Gällivare", "Karlskoga", "Värnamo", "Nybro", "Oskarshamn", "Ystad", "Täby",
  "Köping", "Arvika", "Kiruna", "Skövde", "Södertälje", "Strängnäs", "Huskvarna", "Visby", "Norrtälje", "Huddinge",
];

export function SwedishCityTicker() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % CITIES.length);
    }, 1500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span>Aktiva projekt i</span>
      <span key={index} className="font-medium text-primary animate-pulse">
        {CITIES[index]}
      </span>
    </div>
  );
}
