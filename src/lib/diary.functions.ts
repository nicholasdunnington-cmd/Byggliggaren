import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { diaryInput, diarySaveInput, diaryAttendance, type DiaryEntry, type DiaryPhoto } from './diary';
import { documentAccess } from './document-retention';
import { localDate } from './hours';
import { diaryPeople, diaryDateAllowed, diaryDateRange } from './diary-support';
import { diarySafetyRounds, type DiarySafetyRound } from './safety-round';
const BUCKET='project-diary';
type Context={supabase:SupabaseClient<Database>;userId:string};
async function projectAccess(context:Context,id:string) {
  const {data:project,error}=await context.supabase.from('projects').select('id,name,address,site_brand,industry,active,documents_addon_active,documents_retention_until,address_lat,address_lng,start_date,end_date').eq('id',id).single();
  if (error || !project || project.site_brand!=='byggliggaren' || (project.industry??'bygg')!=='bygg') throw new Error('Byggprojektet hittades inte');
  const {data:viewer}=await context.supabase.rpc('is_project_viewer',{_user:context.userId,_project:id});
  if (!viewer) throw new Error('Du har inte behörighet till entreprenaddagboken');
  const {data:editor}=await context.supabase.rpc('is_project_attendance_admin',{_user:context.userId,_project:id});
  return {project,access:documentAccess(project),editor:editor===true,range:diaryDateRange(project)};
}
async function attendance(context:Context,id:string,date:string) {
  const events: (Parameters<typeof diaryAttendance>[0][number] & {name:string})[]=[];
  for(let from=0;;from+=1000) {
    const {data,error}=await context.supabase.from('check_ins').select('id,employee_id,ts,type,employees(name,companies(name))').eq('project_id',id).order('ts').order('id').range(from,from+999);
    if(error) throw new Error('Närvaron kunde inte hämtas');
    for(const e of data??[]) events.push({id:e.id,employee_id:e.employee_id,ts:e.ts,type:e.type,name:e.employees?.name??'Namn saknas',company:e.employees?.companies?.name??'Företag saknas'});
    if((data??[]).length<1000) break;
  }
  const reviews=new Set<string>();
  for(let from=0;;from+=1000) {
    const {data,error}=await context.supabase.from('attendance_reviews').select('fingerprint').eq('project_id',id).order('id').range(from,from+999);
    if(error) throw new Error('Granskningarna kunde inte hämtas');
    for(const r of data??[]) reviews.add(r.fingerprint);
    if((data??[]).length<1000) break;
  }
  return {summary:diaryAttendance(events,date,reviews),people:diaryPeople(events,date)};
}
async function photoUrls(paths:string[]):Promise<DiaryPhoto[]> {
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  return Promise.all(paths.map(async path=>{const {data,error}=await supabaseAdmin.storage.from(BUCKET).createSignedUrl(path,600);if(error || !data) throw new Error('Bilden kunde inte öppnas');return {path,url:data.signedUrl};}));
}
function pathsFrom(value:unknown):string[] { return Array.isArray(value)?value.filter((p):p is string=>typeof p==='string'):[]; }
export const loadDiary=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((data:unknown)=>diaryInput.extend({page:z.number().int().min(0).default(0)}).parse(data)).handler(async({data,context})=>{
  const {project,access,editor,range}=await projectAccess(context,data.projectId);
  // Not purchased: return only today's company-level attendance so the offer can show the report that is already started.
  if(!access.readable) return {project,range,locked:true,readable:false,editor,entry:null,history:[],hasMore:false,attendance:(await attendance(context,data.projectId,localDate(new Date().toISOString()))).summary,people:[],safetyRounds:[] as DiarySafetyRound[],daysLeft:access.daysLeft};
  const [entryResult,historyResult,summary,roundsResult]=await Promise.all([
    context.supabase.from('project_diary_entries').select('*').eq('project_id',data.projectId).eq('entry_date',data.date).maybeSingle(),
    context.supabase.from('project_diary_entries').select('entry_date,updated_at').eq('project_id',data.projectId).order('entry_date',{ascending:false}).range(data.page*20,data.page*20+20),
    attendance(context,data.projectId,data.date),
    // Godkända skyddsrondsprotokoll för dagen förs in i dagboken utan att någon skriver av dem.
    context.supabase.from('safety_rounds').select('id,round_no,round_date,status,signed_name,items').eq('project_id',data.projectId).eq('status','signed').eq('round_date',data.date).limit(20)
  ]);
  if(entryResult.error || historyResult.error) throw new Error('Dagboken kunde inte hämtas');
  const row=entryResult.data;
  const entry:DiaryEntry|null=row?{id:row.id,entry_date:row.entry_date,work:row.work,obstacles:row.obstacles,incidents:row.incidents,instructions:row.instructions,deliveries:row.deliveries,attendance_people:row.attendance_people as unknown as DiaryEntry['attendance_people'],weather:row.weather,attendance:row.attendance as unknown as DiaryEntry['attendance'],photos:await photoUrls(pathsFrom(row.photos)),updated_at:row.updated_at}:null;
  return {project,range,locked:access.locked || !editor,readable:true,editor,entry,history:(historyResult.data??[]).slice(0,20),hasMore:(historyResult.data??[]).length>20,attendance:entry?.attendance??summary.summary,people:entry?.attendance_people??summary.people,safetyRounds:diarySafetyRounds(roundsResult.data??[],data.date),daysLeft:access.daysLeft};
});
export const saveDiary=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((input:unknown)=>diarySaveInput.parse(input)).handler(async({data,context})=>{
  const {access,editor,range}=await projectAccess(context,data.projectId);
  if(access.locked || !access.readable || !editor) throw new Error('Entreprenaddagboken är låst för ändringar');
  if(!diaryDateAllowed(data.date,range)) throw new Error('Dagen ligger utanför projektets start- och slutdatum');
  const {data:existing,error:readError}=await context.supabase.from('project_diary_entries').select('id,photos,updated_at').eq('project_id',data.projectId).eq('entry_date',data.date).maybeSingle();
  if(readError) throw new Error(readError.message);
  if((existing?.updated_at??null)!==data.expectedUpdatedAt) throw new Error('Rapporten har ändrats av någon annan. Ladda om innan du sparar.');
  const prior=pathsFrom(existing?.photos);const paths:string[]=[];const uploaded:string[]=[];let updatedAt:string|null=null;
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  try {
    for(const photo of data.photos) {
      if(photo.path) { if(!prior.includes(photo.path)) throw new Error('Bilden tillhör inte dagsrapporten');paths.push(photo.path);continue; }
      const bytes=Buffer.from(photo.base64??'','base64');if(bytes.length>1000000 || bytes[0]!==255 || bytes[1]!==216 || bytes[2]!==255) throw new Error('Bilden är inte en giltig komprimerad JPEG');
      const path=`${data.projectId}/${data.date}/${crypto.randomUUID()}.jpg`;
      const {error}=await supabaseAdmin.storage.from(BUCKET).upload(path,bytes,{contentType:'image/jpeg',upsert:false});if(error) throw new Error('Bilden kunde inte sparas');paths.push(path);uploaded.push(path);
    }
    const summary=await attendance(context,data.projectId,data.date);
    const payload={work:data.work,obstacles:data.obstacles,incidents:data.incidents,instructions:data.instructions,deliveries:data.deliveries,weather:data.weather,photos:paths,attendance:JSON.parse(JSON.stringify(summary.summary)),attendance_people:JSON.parse(JSON.stringify(summary.people)),updated_by:context.userId,updated_at:new Date().toISOString()};
    const result=existing?await context.supabase.from('project_diary_entries').update(payload).eq('id',existing.id).eq('updated_at',data.expectedUpdatedAt??'').select('id,updated_at').maybeSingle():await context.supabase.from('project_diary_entries').insert({...payload,project_id:data.projectId,entry_date:data.date,created_by:context.userId}).select('id,updated_at').single();
    if(result.error || !result.data) throw new Error('Rapporten kunde inte sparas. Ladda om om någon annan har ändrat den.');updatedAt=result.data.updated_at;
  } catch(error) {if(uploaded.length) await supabaseAdmin.storage.from(BUCKET).remove(uploaded);throw error;}
  const removed=prior.filter(p=>!paths.includes(p));if(removed.length) await supabaseAdmin.storage.from(BUCKET).remove(removed);
  return {success:true,updatedAt};
});
export const diaryWeather=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((input:unknown)=>diaryInput.parse(input)).handler(async({data,context})=>{
  const {project,access}=await projectAccess(context,data.projectId);
  // Without the add-on only today's weather is served, for the offer preview.
  if(access.readable?access.locked:data.date!==localDate(new Date().toISOString())) return {weather:''};
  if(data.date>localDate(new Date().toISOString()) || project.address_lat==null || project.address_lng==null) return {weather:''};
  try {
    const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
    const {data:cached}=await supabaseAdmin.from('project_diary_weather').select('weather,fetched_at').eq('project_id',data.projectId).eq('entry_date',data.date).maybeSingle();
    const ttl=data.date===localDate(new Date().toISOString())?3600000:86400000;
    if(cached && Date.now()-Date.parse(cached.fetched_at)<ttl) return {weather:cached.weather};
    const {observedDiaryWeather}=await import('./diary-weather.server');
    const weather=await observedDiaryWeather(project.address_lat,project.address_lng,data.date);
    if(weather) await supabaseAdmin.from('project_diary_weather').upsert({project_id:data.projectId,entry_date:data.date,weather,fetched_at:new Date().toISOString()});
    return {weather};
  } catch {return {weather:''};}
});
export const loadDiaryMonth=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((input:unknown)=>diaryInput.parse(input)).handler(async({data,context})=>{
  const {access}=await projectAccess(context,data.projectId);if(!access.readable)return {saved:[],attended:[]};
  const start=data.date.slice(0,7)+'-01';const end=new Date(`${start}T12:00:00Z`);end.setUTCMonth(end.getUTCMonth()+1);const until=end.toISOString().slice(0,10);
  const {data:entries,error}=await context.supabase.from('project_diary_entries').select('entry_date').eq('project_id',data.projectId).gte('entry_date',start).lt('entry_date',until);
  if(error) throw new Error('Kalendern kunde inte hämtas');
  const attended=new Set<string>();
  for(let from=0;;from+=1000){const {data:events,error:readError}=await context.supabase.from('check_ins').select('ts').eq('project_id',data.projectId).gte('ts',new Date(Date.parse(`${start}T00:00:00Z`)-86400000).toISOString()).lt('ts',new Date(Date.parse(`${until}T00:00:00Z`)+86400000).toISOString()).order('ts').order('id').range(from,from+999);if(readError)throw new Error('Närvarodagar kunde inte hämtas');for(const e of events??[]){const d=localDate(e.ts);if(d>=start&&d<until)attended.add(d);}if((events??[]).length<1000)break;}
  return {saved:(entries??[]).map(e=>e.entry_date),attended:[...attended]};
});
