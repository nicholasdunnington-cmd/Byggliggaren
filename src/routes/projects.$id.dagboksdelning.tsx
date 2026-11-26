import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useState } from 'react';
import { Copy, Mail, Share2, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { createDiaryShare,listDiaryShares,revokeDiaryShare } from '@/lib/diary-sharing.functions';
import { shareIsAvailable } from '@/lib/diary-support';
export const Route=createFileRoute('/projects/$id/dagboksdelning')({head:()=>({meta:[{title:'Byggherredelning – entreprenaddagbok | Byggliggaren'},{name:'description',content:'Hantera löpande läsdelning av projektets entreprenaddagbok.'},{property:'og:title',content:'Byggherredelning | Byggliggaren'},{property:'og:description',content:'Projektets inställningar för delning av entreprenaddagboken.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'},{name:'robots',content:'noindex'}]}),component:Sharing});
function Sharing(){
  const {id}=Route.useParams();const qc=useQueryClient();const list=useServerFn(listDiaryShares);const create=useServerFn(createDiaryShare);const revoke=useServerFn(revokeDiaryShare);
  const {data,error}=useQuery({queryKey:['diary-shares',id],queryFn:()=>list({data:{projectId:id}})});
  const [recipient,setRecipient]=useState('');const [days,setDays]=useState(90);const [includeIncidents,setIncludeIncidents]=useState(false);const [url,setUrl]=useState('');const [busy,setBusy]=useState(false);
  async function add(){setBusy(true);try{const result=await create({data:{projectId:id,recipient,days,includeIncidents}});setUrl(`${window.location.origin}/dagbok-delning#${result.token}`);await qc.invalidateQueries({queryKey:['diary-shares',id]});toast.success('Delningslänken är skapad');}catch(e){toast.error(e instanceof Error?e.message:'Delningen kunde inte skapas');}finally{setBusy(false);}}
  async function stop(shareId:string){setBusy(true);try{await revoke({data:{projectId:id,shareId}});setUrl('');await qc.invalidateQueries({queryKey:['diary-shares',id]});toast.success('Delningen är avslutad');}catch(e){toast.error(e instanceof Error?e.message:'Delningen kunde inte avslutas');}finally{setBusy(false);}}
  if(error)return <p role="alert" className="text-sm text-destructive">Endast projektägare och projektadministratörer kan hantera delningarna.</p>;
  if(!data)return <p className="text-sm text-muted-foreground">Laddar delningar…</p>;
  return <section className="max-w-2xl pb-8"><h1 className="text-xl font-semibold">Byggherredelning</h1><p className="mt-2 text-sm text-muted-foreground">Byggherren ser sparade dagsrapporter och nya rapporter löpande, utan att kunna ändra. Närvaro visas per företag, utan namn eller personnummer.</p>
  {!data.canCreate?<p className="mt-5 text-sm">Aktivera det valfria tillägget för att skapa en delning. <Link to="/projects/$id/dokument" params={{id}} className="text-primary underline">Hantera tillägget</Link></p>:<form onSubmit={e=>{e.preventDefault();void add();}} className="mt-6 space-y-4 border-y border-border py-5">
    <div><Label htmlFor="share-recipient">Byggherre / mottagare</Label><Input id="share-recipient" value={recipient} onChange={e=>setRecipient(e.target.value)} maxLength={200} className="mt-2"/></div>
    <div className="max-w-40"><Label htmlFor="share-days">Giltighet i dagar</Label><Input id="share-days" type="number" min={1} max={365} value={days} onChange={e=>setDays(Number(e.target.value))} required className="mt-2"/></div>
    <div className="flex items-center gap-3"><Switch id="share-incidents" checked={includeIncidents} onCheckedChange={setIncludeIncidents}/><Label htmlFor="share-incidents">Ta även med tillbud och arbetsmiljö</Label></div><p className="text-xs text-muted-foreground">Den som har länken kan läsa rapporterna och bilderna. Dela bara med rätt mottagare; undvik känsliga personuppgifter i fritext och bilder. Delningen kan avslutas när som helst.</p>
    <Button type="submit" disabled={busy}>{busy?<Loader2 className="h-4 w-4 animate-spin"/>:<Share2 className="h-4 w-4"/>}Skapa läslänk</Button>
  </form>}
  {url&&<div className="mt-5 space-y-3"><Input aria-label="Delningslänk" readOnly value={url}/><div className="flex flex-wrap gap-3"><Button variant="outline" onClick={async()=>{try{await navigator.clipboard.writeText(url);toast.success('Länken är kopierad');}catch{toast.error('Markera och kopiera länken i fältet');}}}><Copy className="h-4 w-4"/>Kopiera</Button><Button asChild variant="outline"><a href={`mailto:${/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)?encodeURIComponent(recipient):''}?subject=${encodeURIComponent('Entreprenaddagbok – löpande dagsrapporter')}&body=${encodeURIComponent(`Här kan du följa entreprenaddagboken och läsa sparade dagsrapporter:\n\n${url}`)}`}><Mail className="h-4 w-4"/>Dela via e-post</a></Button></div></div>}
  <h2 className="mt-7 font-semibold">Delningar</h2><ul className="mt-3 divide-y divide-border">{data.shares.map(s=><li key={s.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="break-words text-sm font-medium">{s.recipient||'Läsdelning'}</p><p className="text-xs text-muted-foreground">{shareIsAvailable(s)?`Giltig till ${new Date(s.expires_at).toLocaleDateString('sv-SE')}`:s.revoked_at?'Avslutad':'Utgången'}{s.include_incidents?' · Tillbud ingår':''}</p></div>{shareIsAvailable(s)&&<Button size="icon" variant="ghost" aria-label={`Avsluta delning ${s.recipient||''}`} title="Avsluta delning" disabled={busy} onClick={()=>stop(s.id)}><X className="h-4 w-4"/></Button>}</li>)}</ul>{!data.shares.length&&<p className="mt-3 text-sm text-muted-foreground">Ingen delning skapad</p>}
  </section>;
}