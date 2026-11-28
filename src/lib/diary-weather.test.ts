import { expect, it } from 'vitest';
import { parseDiaryWeather, diaryWeatherReport } from './diary-weather';

const text = 'SMHI observationer 2026-11-28 · pågående dag: temperatur -2.4–-0.7 °C (Stockholm-Observatoriekullen A, 12 km; 8 mätningar, till 07:00); vind högsta timmätning 0 m/s (Stockholm-Bromma Flygplats, 17 km; 8 mätningar, till 07:00); nederbörd 0 mm (Stockholm-Observatoriekullen A, 12 km; 7 mätningar, till 07:00). Stationsdata, inte mätning på byggplatsen. Dygnet kan vara ofullständigt.';

it('uses only measurements from the nearest station, never wind from the farther station', () => {
  expect(parseDiaryWeather(text)).toEqual({ tempMin: -2.4, tempMax: -0.7, wind: null, rain: 0, station: 'Stockholm-Observatoriekullen A', distanceKm: 12, ongoing: true });
});

it('selects the nearest station even when it supplies only wind', () => {
  expect(parseDiaryWeather(text.replace('17 km', '5 km'))).toEqual({ tempMin: null, tempMax: null, wind: 0, rain: null, station: 'Stockholm-Bromma Flygplats', distanceKm: 5, ongoing: true });
});

it('preserves manually entered weather instead of treating it as station measurements', () => {
  expect(parseDiaryWeather('Mulet vid arbetsplatsen')).toBeNull();
  expect(diaryWeatherReport('Mulet vid arbetsplatsen')).toBe('Mulet vid arbetsplatsen');
});