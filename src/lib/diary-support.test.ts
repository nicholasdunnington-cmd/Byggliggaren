import { describe, expect, it } from 'vitest';
import { diaryPeople, shareIsAvailable } from './diary-support';
import { diarySaveInput } from './diary';
import { observationStats, stationDistance } from './diary-weather';
const date='2026-11-25';
const input={projectId:'a1867939-4602-4ae1-a59d-fbc8f4c3054b',date,work:'',obstacles:'',weather:'',expectedUpdatedAt:null,photos:[]};
it('kan spara med tomma frivilliga fält och inga bilder',()=>{
  const value=diarySaveInput.parse(input);
  expect(value.work).toBe('');expect(value.incidents).toBe('');expect(value.instructions).toBe('');expect(value.deliveries).toBe('');expect(value.photos).toEqual([]);
});
it('tillåter tre bilder men avvisar en fjärde',()=>{
  expect(diarySaveInput.safeParse({...input,photos:Array.from({length:3},()=>({base64:'/9j/'}))}).success).toBe(true);
  expect(diarySaveInput.safeParse({...input,photos:Array.from({length:4},()=>({base64:'/9j/'}))}).success).toBe(false);
});
it('sparar beställarinstruktioner och materialleveranser var för sig',()=>{
  const value=diarySaveInput.parse({...input,instructions:'Beställaren vill flytta dörren',deliveries:'Gips levererat',incidents:'Halkrisk vid entrén'});
  expect(value.instructions).toBe('Beställaren vill flytta dörren');expect(value.deliveries).toBe('Gips levererat');expect(value.incidents).toBe('Halkrisk vid entrén');
});
it('samlar unika namn enligt svenskt datum utan identitetsnummer',()=>{
  const events=[{employee_id:'1',name:'Test Anna',company:'Test AB',type:'in',ts:'2026-11-24T23:30:00Z',personnummer:'should-not-copy'}, {employee_id:'1',name:'Test Anna',company:'Test AB',type:'out',ts:'2026-11-25T09:30:00Z'}, {employee_id:'2',name:'Test Bo',company:'Test AB',type:'in',ts:'2026-11-25T23:30:00Z'}];
  expect(diaryPeople(events,date)).toEqual([{employeeId:'1',name:'Test Anna',company:'Test AB'}]);
});
it('registrerar utcheckning efter midnatt på rätt närvarodag',()=>{
  expect(diaryPeople([{employee_id:'1',name:'Test Anna',company:'Test AB',type:'in',ts:'2026-11-24T21:00:00Z'},{employee_id:'1',name:'Test Anna',company:'Test AB',type:'out',ts:'2026-11-25T01:00:00Z'}],date)).toHaveLength(1);
});
it('aktiv delning gäller bara före sin utgångstid',()=>{
  const expires_at='2026-11-25T12:00:00Z';
  expect(shareIsAvailable({revoked_at:null,expires_at},Date.parse('2026-11-25T11:59:59Z'))).toBe(true);
  expect(shareIsAvailable({revoked_at:null,expires_at},Date.parse(expires_at))).toBe(false);
});
it('avslutad delning gäller aldrig även om giltighet återstår',()=>{
  expect(shareIsAvailable({revoked_at:'2026-11-25T10:00:00Z',expires_at:'2027-01-01T00:00:00Z'},Date.parse('2026-11-25T11:00:00Z'))).toBe(false);
});
it('saknad eller felaktig utgångstid ger inte åtkomst',()=>expect(shareIsAvailable({revoked_at:null,expires_at:'invalid'})).toBe(false));
it('temperatur avgränsas på svenskt dygn och osäkra/saknade värden utesluts',()=>{
  const values=[{date:Date.parse('2026-11-24T23:00:00Z'),value:'2.5',quality:'G'},{date:Date.parse('2026-11-25T12:00:00Z'),value:'5',quality:'G'},{date:Date.parse('2026-11-25T13:00:00Z'),value:'20',quality:'Y'},{date:Date.parse('2026-11-25T14:00:00Z'),value:'',quality:'G'},{date:Date.parse('2026-11-25T23:00:00Z'),value:'-5',quality:'G'}];
  expect(observationStats(values,date)).toEqual({min:2.5,max:5,sum:7.5,count:2,last:Date.parse('2026-11-25T12:00:00Z')});
});
it('nederbördsintervall som slutar vid midnatt hör till föregående dygn',()=>{
  const values=[{date:Date.parse('2026-11-24T23:00:00Z'),value:'8',quality:'G'},{date:Date.parse('2026-11-25T00:00:00Z'),value:'1.2',quality:'G'},{date:Date.parse('2026-11-25T23:00:00Z'),value:'2.3',quality:'G'}];
  expect(observationStats(values,date,true)?.sum).toBe(3.5);
});
it('saknade observationer blir tomt underlag, inte noll graders väder',()=>expect(observationStats([],date)).toBeNull());
it('stationens avstånd baseras på projektets koordinater',()=>{
  expect(stationDistance(59.3417,18.0549,{latitude:59.3417,longitude:18.0549})).toBe(0);
  expect(stationDistance(59.3417,18.0549,{latitude:60.3417,longitude:18.0549})).toBeCloseTo(111.195,2);
});
import { parseDiaryWeather } from './diary-weather';
describe('entreprenaddagbokens väderruta', () => {
  it('läser temperatur, vind, nederbörd och mätstation ur sparat SMHI-väder', () => {
    const text = 'SMHI observationer 2026-11-21: temperatur -1.5–4.2 °C (Stockholm-Observatoriekullen A, 4 km; 24 mätningar, till 23:00); vind högsta timmätning 7.3 m/s (Stockholm-Bromma Flygplats, 9 km; 24 mätningar, till 23:00); nederbörd 1.2 mm (Stockholm-Observatoriekullen A, 4 km; 24 mätningar, till 23:00). Stationsdata, inte mätning på byggplatsen. Dygnet kan vara ofullständigt.';
    expect(parseDiaryWeather(text)).toEqual({ tempMin: -1.5, tempMax: 4.2, wind: 7.3, rain: 1.2, station: 'Stockholm-Observatoriekullen A', distanceKm: 4, ongoing: false });
  });
  it('visar egen vädertext som text och saknade mätvärden som tomma', () => {
    expect(parseDiaryWeather('Mulet, 4 grader, lätt regn')).toBeNull();
    const partial = parseDiaryWeather('SMHI observationer 2026-11-26 · pågående dag: temperatur 2–3 °C (Tullinge A, 12 km; 9 mätningar, till 09:00); vind: observation saknas; nederbörd: observation saknas. Stationsdata.');
    expect(partial).toMatchObject({ tempMin: 2, tempMax: 3, wind: null, rain: null, ongoing: true });
  });
});
