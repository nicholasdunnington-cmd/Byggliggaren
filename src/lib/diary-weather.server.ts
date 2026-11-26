import { z } from 'zod';
import { localDate } from './hours';
import { stationDistance, observationStats, type Observation } from './diary-weather';
const BASE = 'https://opendata-download-metobs.smhi.se/api/version/1.0';
const stationSchema = z.object({ station: z.array(z.object({ key: z.string().regex(/^\d+$/), name: z.string(), latitude: z.number(), longitude: z.number(), active: z.boolean(), from: z.number(), to: z.number() })) });
const valuesSchema = z.object({ value: z.array(z.object({ date: z.number(), value: z.string(), quality: z.string() })) });
async function json(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error('Observationer saknas');
  return response.json();
}
async function archive(url: string, date: string, intervalEnd: boolean): Promise<Observation[]> {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok || !response.body) return [];
  const reader = response.body.getReader(); const decoder = new TextDecoder();
  const values: Observation[] = []; let buffer = ''; let total = 0;
  try {
    while (true) {
      const { value, done } = await reader.read(); if (done) break;
      total += value.length; if (total > 32_000_000) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n'); buffer = lines.pop() ?? '';
      for (const line of lines) {
        const parts = line.trim().split(';'); const d = parts[0], time = parts[1], number = parts[2], quality = parts[3];
        if (!d || !time || number == null || !/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{2}:\d{2}:\d{2}$/.test(time)) continue;
        const ts = Date.parse(`${d}T${time}Z`); if (!Number.isFinite(ts)) continue;
        const day = localDate(new Date(ts-(intervalEnd?1:0)).toISOString());
        if (day > date && values.length) return values;
        if (day === date) values.push({ date: ts, value: number.replace(',','.'), quality: quality ?? '' });
      }
    }
    return values;
  } finally { await reader.cancel().catch(()=>{}); }
}
/** Independent station observations, never forecasts or exact-site claims. */
export async function observedDiaryWeather(lat: number, lon: number, date: string) {
  const today = localDate(new Date().toISOString()); if (date > today) return '';
  const recent = Date.now() - Date.parse(`${date}T12:00:00Z`) < 110*86400000;
  const results = await Promise.all([['1','temperatur'],['4','vind'],['7','nederbörd']].map(async ([parameter,label]) => {
    if (!parameter || !label) return '';
    try {
      const { station } = stationSchema.parse(await json(`${BASE}/parameter/${parameter}.json`));
      const target = Date.parse(`${date}T12:00:00Z`);
      const nearest = station.filter(s => s.from <= target && s.to >= target-86400000 && (!recent || s.active)).map(s => ({...s, distance: stationDistance(lat,lon,s)})).filter(s => s.distance <= 100).sort((a,b)=>a.distance-b.distance).slice(0,3);
      for (const s of nearest) {
        const base = `${BASE}/parameter/${parameter}/station/${s.key}/period`;
        const values = recent ? valuesSchema.parse(await json(`${base}/latest-months/data.json`)).value : await archive(`${base}/corrected-archive/data.csv`,date,parameter==='7');
        const stats = observationStats(values,date,parameter==='7'); if (!stats) continue;
        const result = parameter === '1' ? `${stats.min}–${stats.max} °C` : parameter === '4' ? `högsta timmätning ${stats.max} m/s` : `${stats.sum} mm`;
        const last = new Date(stats.last).toLocaleTimeString('sv-SE',{timeZone:'Europe/Stockholm',hour:'2-digit',minute:'2-digit'});
        return `${label} ${result} (${s.name}, ${Math.round(s.distance)} km; ${stats.count} mätningar, till ${last})`;
      }
      return `${label}: observation saknas`;
    } catch { return `${label}: observation saknas`; }
  }));
  if (results.every(r=>!r || r.includes('observation saknas'))) return '';
  return `SMHI observationer ${date}${date===today?' · pågående dag':''}: ${results.join('; ')}. Stationsdata, inte mätning på byggplatsen. Dygnet kan vara ofullständigt.`;
}