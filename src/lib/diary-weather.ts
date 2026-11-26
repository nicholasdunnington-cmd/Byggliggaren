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