import { localDate } from './hours';
export type Observation = { date: number; value: string; quality: string };
export function dayObservations(values: Observation[], date: string, intervalEnd = false) {
  return values.filter(v => Number.isFinite(v.date) && localDate(new Date(v.date - (intervalEnd ? 1 : 0)).toISOString()) === date && v.value.trim() !== '' && Number.isFinite(Number(v.value)) && v.quality !== 'Y');
}
export function observationStats(values: Observation[], date: string, intervalEnd = false) {
  const selected = dayObservations(values, date, intervalEnd);
  if (!selected.length) return null;
  const numbers = selected.map(v => Number(v.value));
  return { min: Math.min(...numbers), max: Math.max(...numbers), sum: Math.round(numbers.reduce((a,b)=>a+b,0)*10)/10, count: selected.length, last: Math.max(...selected.map(v=>v.date)) };
}
export function stationDistance(lat: number, lon: number, station: { latitude: number; longitude: number }) {
  const rad = Math.PI/180;
  const a = Math.sin((station.latitude-lat)*rad/2)**2 + Math.cos(lat*rad)*Math.cos(station.latitude*rad)*Math.sin((station.longitude-lon)*rad/2)**2;
  return 6371*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}
export type DiaryWeatherFacts = { tempMin: number | null; tempMax: number | null; wind: number | null; rain: number | null; station: string | null; distanceKm: number | null; ongoing: boolean };
/** Reads the measured values back out of the stored SMHI text; null for text the user wrote. */
export function parseDiaryWeather(text: string): DiaryWeatherFacts | null {
  if (!text.startsWith('SMHI observationer')) return null;
  const temp = /temperatur (-?[\d.]+)–(-?[\d.]+) °C \((.+?), (\d+) km;/.exec(text);
  const wind = /vind högsta timmätning (-?[\d.]+) m\/s \((.+?), (\d+) km;/.exec(text);
  const rain = /nederbörd (-?[\d.]+) mm \((.+?), (\d+) km;/.exec(text);
  if (!temp && !wind && !rain) return null;
  const places = [temp ? { name: temp[3], distance: Number(temp[4]) } : null, wind ? { name: wind[2], distance: Number(wind[3]) } : null, rain ? { name: rain[2], distance: Number(rain[3]) } : null];
  const nearest = places.filter(p => p != null).sort((a, b) => a.distance - b.distance)[0];
  if (!nearest) return null;
  const sameStation = (name: string | undefined) => name === nearest.name;
  return {
    tempMin: temp && sameStation(temp[3]) ? Number(temp[1]) : null, tempMax: temp && sameStation(temp[3]) ? Number(temp[2]) : null,
    wind: wind && sameStation(wind[2]) ? Number(wind[1]) : null, rain: rain && sameStation(rain[2]) ? Number(rain[1]) : null,
    station: nearest.name ?? null, distanceKm: nearest.distance,
    ongoing: text.includes('pågående dag'),
  };
}

/** Compact station-only presentation; stored observations and manual notes remain unchanged. */
export function diaryWeatherSummary(facts: DiaryWeatherFacts): string {
  const n = (value: number) => value.toLocaleString('sv-SE', { maximumFractionDigits: 1 }).replace('−', '-');
  const values = [
    facts.tempMin != null && facts.tempMax != null ? `${n(facts.tempMin)} till ${n(facts.tempMax)} °C` : null,
    facts.wind != null ? `vind högst ${n(facts.wind)} m/s` : null,
    facts.rain != null ? `nederbörd ${n(facts.rain)} mm` : null,
  ].filter(Boolean).join(' · ');
  return `${values}${facts.station ? ` (${facts.station})` : ''}${facts.ongoing ? ' · pågående dag' : ''}`;
}

export function diaryWeatherReport(text: string): string {
  const facts = parseDiaryWeather(text);
  return facts ? diaryWeatherSummary(facts) : text;
}
