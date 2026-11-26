import { z } from 'zod';
import { analyzeAttendance, validatedAttendancePairs, type AttendanceEvent } from './attendance-analysis';
import { localDate } from './hours';
import type { DiaryPerson } from './diary-support';
export const DIARY_MAX_PHOTOS = 3;
export const diaryDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(d => { const date = new Date(`${d}T12:00:00Z`); return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === d; }, 'Ogiltigt datum');
export const diaryInput = z.object({ projectId: z.string().uuid(), date: diaryDate });
export const diarySaveInput = diaryInput.extend({work:z.string().max(10000),obstacles:z.string().max(10000),incidents:z.string().max(10000).default(''),instructions:z.string().max(10000).default(''),deliveries:z.string().max(10000).default(''),weather:z.string().max(1500),expectedUpdatedAt:z.string().nullable(),photos:z.array(z.object({path:z.string().max(300).optional(),base64:z.string().max(1300000).optional()}).refine(p=>Boolean(p.path)!==Boolean(p.base64),'Ogiltig bild')).max(DIARY_MAX_PHOTOS)});
export type DiaryPhoto = { path: string; url: string };
export type DiaryAttendance = { rows: { company: string; people: number; hours: number }[]; unresolved: number; open: number };
export type DiaryEntry = { id: string; entry_date: string; work: string; obstacles: string; weather: string; attendance: DiaryAttendance; photos: DiaryPhoto[]; updated_at: string; incidents?: string; instructions?: string; deliveries?: string; attendance_people?: DiaryPerson[] };
export function diaryAttendance(events: (AttendanceEvent & { company: string })[], date: string, reviews = new Set<string>()): DiaryAttendance {
  const issues = analyzeAttendance(events, reviews);
  const pairs = validatedAttendancePairs(events, issues);
  const rows = new Map<string, {company: string; people: Set<string>; hours: number}>();
  for (const e of events) {
    if (e.type !== 'in' || localDate(e.ts) !== date) continue;
    const row = rows.get(e.company) ?? {company:e.company, people:new Set<string>(), hours:0};
    row.people.add(e.employee_id); rows.set(e.company,row);
  }
  for (let i=0;i<pairs.length;i+=2) {
    const a=pairs[i], b=pairs[i+1]; if (!a || !b || localDate(a.ts)!==date) continue;
    const row=rows.get(a.company); if (row) row.hours += (Date.parse(b.ts)-Date.parse(a.ts))/3600000;
  }
  const open = new Map<string, AttendanceEvent>();
  for (const e of [...events].sort((a,b)=>a.ts.localeCompare(b.ts))) { if (e.type==='in') { if (!open.has(e.employee_id)) open.set(e.employee_id,e); } else open.delete(e.employee_id); }
  return {rows:[...rows.values()].map(r=>({company:r.company,people:r.people.size,hours:Math.round(r.hours*100)/100})), unresolved:issues.filter(i=>i.date===date && i.blocking && !i.reviewed).length, open:[...open.values()].filter(e=>localDate(e.ts)===date).length};
}
export async function compressDiaryPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Välj en bild');
  const bitmap = await createImageBitmap(file);
  try {
    const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas'); canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
    const ctx=canvas.getContext('2d');if (!ctx) throw new Error('Bilden kunde inte förberedas');
    ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    for (const quality of [0.8,0.65,0.5]) { const data=canvas.toDataURL('image/jpeg',quality).split(',')[1];if (data && data.length<=1_300_000) return data; }
    throw new Error('Bilden är för stor efter komprimering. Välj en mindre bild.');
  } finally { bitmap.close(); }
}
