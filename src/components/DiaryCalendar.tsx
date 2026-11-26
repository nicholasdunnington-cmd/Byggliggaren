import { Calendar } from '@/components/ui/calendar';
import { sv } from 'date-fns/locale';
export function diaryCalendarDate(date:Date){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;}
export function DiaryCalendar({date,month,onDate,onMonth,saved,attended=[],disabled=false}:{date:string;month:Date;onDate:(d:string)=>void;onMonth:(d:Date)=>void;saved:string[];attended?:string[];disabled?:boolean}){
  const done=new Set(saved);const present=new Set(attended);
  return <Calendar locale={sv} weekStartsOn={1} mode="single" selected={new Date(`${date}T12:00:00`)} month={month} onMonthChange={onMonth} onSelect={d=>{if(d)onDate(diaryCalendarDate(d));}} disabled={disabled} className="mx-auto [--cell-size:2.5rem]" modifiers={{saved:d=>done.has(diaryCalendarDate(d)),missing:d=>present.has(diaryCalendarDate(d))&&!done.has(diaryCalendarDate(d))}} modifiersClassNames={{saved:'font-semibold text-success [&_button]:underline [&_button]:decoration-success [&_button]:underline-offset-4',missing:'text-warning [&_button]:underline [&_button]:decoration-warning [&_button]:underline-offset-4'}}/>;
}