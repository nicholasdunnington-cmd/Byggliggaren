import {it,expect} from 'vitest';
import {diaryAttendance,diaryDate,DIARY_MAX_PHOTOS} from './diary';
it('högst tre bilder per dagsrapport',()=>expect(DIARY_MAX_PHOTOS).toBe(3));
it('avvisar ogiltigt datum',()=>expect(diaryDate.safeParse('2026-02-30').success).toBe(false));
it('öppna pass räknar personer utan att hitta på timmar',()=>{const result=diaryAttendance([{id:'1',employee_id:'a',company:'Bygg AB',type:'in',ts:'2026-11-26T07:00:00Z'}],'2026-11-26');expect(result.rows).toEqual([{company:'Bygg AB',people:1,hours:0}]);expect(result.open).toBe(1);});
it('sparar företagsnivå och timmar för avslutat pass utan personuppgifter',()=>{const result=diaryAttendance([{id:'1',employee_id:'a',company:'Bygg AB',type:'in',ts:'2026-11-26T07:00:00Z'},{id:'2',employee_id:'a',company:'Bygg AB',type:'out',ts:'2026-11-26T15:00:00Z'}],'2026-11-26');expect(result.rows).toEqual([{company:'Bygg AB',people:1,hours:8}]);expect(result.open).toBe(0);});
