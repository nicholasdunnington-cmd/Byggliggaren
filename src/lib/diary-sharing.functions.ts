import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { documentAccess } from './document-retention';
import { diaryDate, type DiaryEntry } from './diary';
import { shareIsAvailable } from './diary-support';
import { getSiteBrand } from './site-brand';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
const projectInput = z.object({projectId:z.string().uuid()});
async function manage(supabase:SupabaseClient<Database>,userId:string,id:string,writing=false){
  const {data:allowed}=await supabase.rpc('is_project_attendance_admin',{_user:userId,_project:id});
  if(!allowed)throw new Error('Endast projektägare och projektadministratörer får hantera delningar');
  const {data:p}=await supabase.from('projects').select('site_brand,industry,active,documents_addon_active,documents_retention_until').eq('id',id).single();
  if(!p||p.site_brand!=='byggliggaren'||(p.industry??'bygg')!=='bygg')throw new Error('Byggprojektet hittades inte');
  const access=documentAccess(p);if(writing&&(!access.readable||access.locked))throw new Error('Aktivera tillägget för att skapa en delning');
  return access;
}
async function digest(token:string){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
export const listDiaryShares=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((input:unknown)=>projectInput.parse(input)).handler(async({data,context})=>{
  const access=await manage(context.supabase,context.userId,data.projectId);
  const {data:shares,error}=await context.supabase.from('project_diary_shares').select('id,recipient,include_incidents,expires_at,revoked_at,created_at').eq('project_id',data.projectId).order('created_at',{ascending:false}).limit(100);
  if(error)throw new Error('Delningarna kunde inte hämtas');return {shares:shares??[],canCreate:access.readable&&!access.locked};
});
export const createDiaryShare=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((input:unknown)=>projectInput.extend({recipient:z.string().trim().max(200),includeIncidents:z.boolean().default(false),days:z.number().int().min(1).max(365).default(90)}).parse(input)).handler(async({data,context})=>{
  await manage(context.supabase,context.userId,data.projectId,true);
  const bytes=crypto.getRandomValues(new Uint8Array(32));const token=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const expiresAt=new Date(Date.now()+data.days*86400000).toISOString();
  const {error}=await supabaseAdmin.from('project_diary_shares').insert({project_id:data.projectId,recipient:data.recipient,include_incidents:data.includeIncidents,token_hash:await digest(token),expires_at:expiresAt,created_by:context.userId});
  if(error)throw new Error('Delningen kunde inte skapas');return {token,expiresAt};
});
export const revokeDiaryShare=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator((input:unknown)=>projectInput.extend({shareId:z.string().uuid()}).parse(input)).handler(async({data,context})=>{
  await manage(context.supabase,context.userId,data.projectId);
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const {data:row,error}=await supabaseAdmin.from('project_diary_shares').update({revoked_at:new Date().toISOString()}).eq('id',data.shareId).eq('project_id',data.projectId).select('id').maybeSingle();
  if(error||!row)throw new Error('Delningen kunde inte avslutas');return {success:true};
});
/** Public capability read: token lookup, expiry, revocation, entitlement and brand on EVERY read. No ledger identities. */
export const readSharedDiary=createServerFn({method:'POST'}).inputValidator((input:unknown)=>z.object({token:z.string().regex(/^[a-f0-9]{64}$/),date:diaryDate,month:diaryDate.optional()}).parse(input)).handler(async({data})=>{
  if(getSiteBrand()!=='byggliggaren')throw new Error('Delningen är inte tillgänglig');
  const {supabaseAdmin}=await import('@/integrations/supabase/client.server');
  const {data:share}=await supabaseAdmin.from('project_diary_shares').select('project_id,expires_at,revoked_at,include_incidents').eq('token_hash',await digest(data.token)).maybeSingle();
  if(!share||!shareIsAvailable(share))throw new Error('Delningen har avslutats eller gått ut');
  const {data:project}=await supabaseAdmin.from('projects').select('id,name,address,site_brand,industry,active,documents_addon_active,documents_retention_until').eq('id',share.project_id).single();
  if(!project||project.site_brand!=='byggliggaren'||(project.industry??'bygg')!=='bygg'||!documentAccess(project).readable)throw new Error('Delningen är inte tillgänglig');
  const start=(data.month??data.date).slice(0,7)+'-01';const next=new Date(`${start}T12:00:00Z`);next.setUTCMonth(next.getUTCMonth()+1);
  const [entryResult,monthResult]=await Promise.all([
    supabaseAdmin.from('project_diary_entries').select('id,entry_date,work,obstacles,weather,instructions,deliveries,incidents,attendance,photos,updated_at').eq('project_id',project.id).eq('entry_date',data.date).maybeSingle(),
    supabaseAdmin.from('project_diary_entries').select('entry_date').eq('project_id',project.id).gte('entry_date',start).lt('entry_date',next.toISOString().slice(0,10))
  ]);
  if(entryResult.error||monthResult.error)throw new Error('Dagsrapporten kunde inte hämtas');
  const row=entryResult.data;let entry:DiaryEntry|null=null;
  if(row){
    const paths=Array.isArray(row.photos)?row.photos.filter((v):v is string=>typeof v==='string'&&v.startsWith(`${project.id}/${row.entry_date}/`)):[];
    const photos=await Promise.all(paths.map(async path=>{const {data:url,error}=await supabaseAdmin.storage.from('project-diary').createSignedUrl(path,60);if(error||!url)throw new Error('Bilden kunde inte öppnas');return {path:'',url:url.signedUrl};}));
    const attendance=z.object({rows:z.array(z.object({company:z.string(),people:z.number(),hours:z.number()})),unresolved:z.number().default(0),open:z.number().default(0)}).parse(row.attendance);
    entry={id:row.id,entry_date:row.entry_date,work:row.work,obstacles:row.obstacles,weather:row.weather,instructions:row.instructions,deliveries:row.deliveries,incidents:share.include_incidents?row.incidents:'',attendance,photos,updated_at:row.updated_at};
  }
  return {project:{name:project.name,address:project.address},entry,saved:(monthResult.data??[]).map(r=>r.entry_date),expiresAt:share.expires_at};
});