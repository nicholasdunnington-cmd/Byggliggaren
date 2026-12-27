import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { getProjectQuality, reviewWorkerCompletion } from '@/lib/data-quality.functions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { ClipboardCheck, ChevronDown, ChevronUp, Check, X, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

export function ProjectQualityCheck({ projectId, compact = false }: { projectId: string; compact?: boolean }) {
  const get = useServerFn(getProjectQuality);
  const review = useServerFn(reviewWorkerCompletion);
  const qc = useQueryClient();
  const [expanded, setExpanded] = useState(false);
  const [selected, setSelected] = useState<{ id: string; proposed_name: string; proposed_identity: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['project-quality', projectId], queryFn: () => get({ data: { projectId } }), retry: false });
  async function decide(approve: boolean) {
    if (!selected) return;
    setBusy(true);
    try {
      await review({ data: { requestId: selected.id, approve } });
      setSelected(null);
      await Promise.all([qc.invalidateQueries({ queryKey: ['project-quality', projectId] }), qc.invalidateQueries({ queryKey: ['employees', projectId] })]);
      toast.success(approve ? 'Uppgifterna har uppdaterats' : 'Förslaget har avvisats');
    } catch(e) { toast.error(e instanceof Error ? e.message : 'Kunde inte spara'); }
    finally { setBusy(false); }
  }
  const count = data ? data.people.length + data.companies.length + (data.projectMissing.length ? 1 : 0) : 0;
  return <section aria-label="Kvalitetskontroll" className={compact ? "border-t border-border pt-4 space-y-3" : "border-y border-border py-5 space-y-3"}>
    <div className="flex items-start justify-between gap-3">
      <div><h2 className="flex items-center gap-2 font-semibold"><ClipboardCheck className="h-5 w-5 text-primary" />Kvalitetskontroll</h2>
        <p className="mt-1 text-sm text-muted-foreground">{isPending ? 'Kontrollerar uppgifter…' : isError ? 'Kunde inte hämta kontrollen. Projektadminbehörighet krävs.' : compact ? `${count} ${count === 1 ? 'post' : 'poster'} att kontrollera · ${data?.requests.length ?? 0} att granska` : `${count} poster behöver kompletteras eller kontrolleras · ${data?.requests.length ?? 0} kompletteringar väntar på granskning`}</p>
        {(!compact || expanded) && <p className="mt-1 text-xs italic text-muted-foreground">Tips: Skatteverket kräver fullständigt namn och personnummer (eller födelsedatum/annan identitetsuppgift) för alla som är verksamma på byggarbetsplatsen. Som projektägare ansvarar du för att uppgifterna är korrekta.</p>}
      </div>
      <Button variant="ghost" size="icon" aria-label="Uppdatera kvalitetskontroll" onClick={() => void refetch()}><RefreshCw className="h-4 w-4" /></Button>
    </div>
    {data && <>
      <Button variant="outline" size="sm" onClick={() => setExpanded(!expanded)} className="gap-2" aria-expanded={expanded}>{expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}{expanded ? 'Dölj detaljer' : 'Visa saknade uppgifter'}</Button>
      {expanded && <div className="space-y-5 text-sm">
        <div><h3 className="font-medium mb-2">Projektet</h3>{data.projectMissing.length ? <ul className="list-disc pl-5 text-muted-foreground space-y-1">{data.projectMissing.map(v => <li key={v}>{v}</li>)}</ul> : <p className="text-muted-foreground">Inga tomma kontrollfält.</p>}<p className="mt-2 text-xs text-muted-foreground">Kontrollen visar saknade uppgifter, inte en juridisk bedömning eller verifiering av identitet.</p></div>
        <div><h3 className="font-medium mb-2">Företag</h3>{data.companies.length ? data.companies.map(c => <div key={c.id} className="border-b border-border py-2"><span className="font-medium break-words">{c.name || 'Namnlöst företag'}</span><p className="text-muted-foreground break-words">{c.missing.join(' · ')}</p></div>) : <p className="text-muted-foreground">{data.people.length ? 'Inga tomma kontrollfält på registrerade företag.' : 'Kontrollera att alla företag som arbetar på platsen är registrerade.'}</p>}</div>
        <div><h3 className="font-medium mb-2">Personer</h3>{data.people.length ? data.people.map(p => <div key={p.id} className="border-b border-border py-2"><span className="font-medium break-words">{p.name || 'Namnlös person'}</span><span className="text-muted-foreground"> · {p.company}</span><p className="text-muted-foreground break-words">{p.missing.join(' · ')}</p>{p.lastRemindedAt && <p className="mt-1 text-xs italic text-muted-foreground break-words">Byggliggaren har påmint arbetaren att komplettera sina uppgifter. Senaste påminnelse: <time dateTime={p.lastRemindedAt}>{new Date(p.lastRemindedAt).toLocaleDateString('sv-SE', { timeZone: 'Europe/Stockholm' })}</time>.</p>}</div>) : <p className="text-muted-foreground">Inga tomma kontrollfält på registrerade personer.</p>}</div>
        <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" asChild><Link to="/projects/$id" params={{ id: projectId }}>Komplettera projektuppgifter</Link></Button><Button variant="outline" size="sm" asChild><Link to="/projects/$id/team" params={{ id: projectId }}>Komplettera personer och företag</Link></Button></div>
      </div>}
      {data.requests.length > 0 && <div className="space-y-2"><h3 className="text-sm font-medium">Kompletteringar att granska</h3>{data.requests.map(r => <div key={r.id} className="flex items-center justify-between gap-3 border-b border-border py-2 text-sm"><div className="min-w-0"><p className="font-medium break-words">{r.proposed_name}</p><p className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString('sv-SE', { timeZone: 'Europe/Stockholm' })}</p></div><Button variant="outline" size="sm" onClick={() => setSelected(r)}>Granska</Button></div>)}</div>}
    </>}
    <Dialog open={Boolean(selected)} onOpenChange={open => { if (!open) setSelected(null); }}><DialogContent className="max-w-md"><DialogHeader><DialogTitle>Granska komplettering</DialogTitle><DialogDescription>Godkänn bara uppgifter som hör till rätt person. Originalstämplingarna ändras inte.</DialogDescription></DialogHeader>{selected && <div className="space-y-3 text-sm"><div><p className="text-muted-foreground">Föreslaget namn</p><p className="font-medium break-words">{selected.proposed_name}</p></div><div><p className="text-muted-foreground">Föreslagen identitetsuppgift</p><p className="font-medium break-words">{selected.proposed_identity || 'Befintlig uppgift behålls'}</p></div></div>}<DialogFooter className="gap-2"><Button variant="outline" disabled={busy} onClick={() => void decide(false)}><X className="h-4 w-4" />Avvisa</Button><Button disabled={busy} onClick={() => void decide(true)}><Check className="h-4 w-4" />Godkänn</Button></DialogFooter></DialogContent></Dialog>
  </section>;
}