import { Cloud, CloudRain, CloudSnow, Droplets, MapPin, Wind } from 'lucide-react';
import type { DiaryWeatherFacts } from '@/lib/diary-weather';

const n = (value: number) => value.toLocaleString('sv-SE', { maximumFractionDigits: 1 }).replace('-', '−');

/** Measured station values in a weather-app layout: place, large temperature, then high/low, wind and precipitation. */
export function DiaryWeatherCard({ facts }: { facts: DiaryWeatherFacts }) {
  const wet = (facts.rain ?? 0) > 0;
  const cold = (facts.tempMax ?? 1) <= 0;
  const Icon = wet ? (cold ? CloudSnow : CloudRain) : Cloud;
  const summary = [
    facts.rain == null ? null : wet ? (cold ? 'Snö eller snöblandat' : 'Nederbörd') : 'Uppehåll',
    facts.wind == null ? null : facts.wind >= 14 ? 'hård vind' : facts.wind >= 8 ? 'blåsigt' : 'svag vind',
  ].filter(Boolean).join(', ');
  return (
    <div className="rounded-xl bg-primary p-4 text-primary-foreground">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-xs opacity-75"><MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />{facts.distanceKm != null ? `SMHI-station ${facts.distanceKm} km från byggplatsen` : 'SMHI-station'}</p>
          <p className="mt-1 text-lg font-bold leading-tight">{(facts.station ?? 'Närmaste mätstation').replace(/-/g, '-\u200b')}</p>
          {summary && <p className="mt-2 text-sm opacity-90">{summary.charAt(0).toUpperCase() + summary.slice(1)}</p>}
        </div>
        <div className="shrink-0 text-right">
          <p className="flex items-center justify-end gap-2 text-4xl font-bold leading-none tabular-nums"><Icon className="h-8 w-8 opacity-90" aria-hidden />{facts.tempMax == null ? '–' : `${n(facts.tempMax)}°`}</p>
          <p className="mt-1 text-xs opacity-75">{facts.tempMax == null ? 'Temperatur saknas' : 'Dagens högsta'}</p>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-primary-foreground/20 pt-3 text-sm">
        <div><dt className="text-xs opacity-75">Högst / lägst</dt><dd className="mt-0.5 whitespace-nowrap font-semibold tabular-nums">{facts.tempMax == null || facts.tempMin == null ? '–' : `${n(facts.tempMax)}° / ${n(facts.tempMin)}°`}</dd></div>
        <div><dt className="flex items-center gap-1 text-xs opacity-75"><Wind className="h-3.5 w-3.5" aria-hidden />Vind, högst</dt><dd className="mt-0.5 whitespace-nowrap font-semibold tabular-nums">{facts.wind == null ? '–' : `${n(facts.wind)} m/s`}</dd></div>
        <div><dt className="flex items-center gap-1 text-xs opacity-75"><Droplets className="h-3.5 w-3.5" aria-hidden />Nederbörd</dt><dd className="mt-0.5 whitespace-nowrap font-semibold tabular-nums">{facts.rain == null ? '–' : `${n(facts.rain)} mm`}</dd></div>
      </dl>
      {facts.ongoing && <p className="mt-3 text-xs opacity-75">Dagen pågår – värdena kan ändras.</p>}
    </div>
  );
}
