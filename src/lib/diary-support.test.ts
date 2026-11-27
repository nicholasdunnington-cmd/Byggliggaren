import { describe, expect, it } from 'vitest';
import { clampDiaryDate, diaryDateAllowed, diaryDateRange, diaryPeople } from './diary-support';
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
it('dagboken gäller från projektets startdatum till och med slutdatum',()=>{
  const range=diaryDateRange({start_date:'2026-11-02',end_date:'2026-12-18'});
  expect(diaryDateAllowed('2026-11-01',range)).toBe(false);
  expect(diaryDateAllowed('2026-11-02',range)).toBe(true);
  expect(diaryDateAllowed('2026-12-18',range)).toBe(true);
  expect(diaryDateAllowed('2026-12-19',range)).toBe(false);
});
it('projekt som gäller tillsvidare har ingen bortre gräns',()=>{
  const range=diaryDateRange({start_date:'2026-11-02',end_date:null});
  expect(diaryDateAllowed('2030-01-01',range)).toBe(true);
  expect(diaryDateAllowed('2026-11-01',range)).toBe(false);
});
it('dagens datum utanför perioden flyttas till närmaste projektdag',()=>{
  const range={from:'2026-11-02',to:'2026-12-18'};
  expect(clampDiaryDate('2026-10-01',range)).toBe('2026-11-02');
  expect(clampDiaryDate('2027-01-05',range)).toBe('2026-12-18');
  expect(clampDiaryDate('2026-11-27',range)).toBe('2026-11-27');
});
