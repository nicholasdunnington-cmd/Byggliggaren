import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { recordWorkerCompletionReminder, submitWorkerCompletion } from '@/lib/data-quality.functions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { IdScanDialog } from '@/components/IdScanDialog';
import { ScanLine } from 'lucide-react';

export function WorkerCompletionDialog({ token, employeeId, info, lang, onClose }: { token: string; employeeId: string; info: { name: string; identityMissing: boolean; missing: string[] }; lang: string; onClose: () => void }) {
  const sv = lang === 'sv';
  const [name, setName] = useState(info.name);
  const [identity, setIdentity] = useState('');
  const [scan, setScan] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<false | 'applied' | 'review'>(false);
  const submit = useServerFn(submitWorkerCompletion);
  const recordReminder = useServerFn(recordWorkerCompletionReminder);
  const reminderRecorded = useRef(false);
  useEffect(() => {
    if (reminderRecorded.current) return;
    reminderRecorded.current = true;
    // This dialog mounts only after check-in. Tracking never delays check-in or dismissal.
    void recordReminder({ data: { token, employeeId } }).catch(() => { reminderRecorded.current = false; });
  }, [recordReminder, token, employeeId]);
  return <>
    <Dialog open={!scan} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="checkin-controls max-w-md max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{saved === 'applied' ? (sv ? 'Uppgifterna är sparade' : 'Details saved') : saved ? (sv ? 'Komplettering skickad' : 'Details submitted') : (sv ? 'Komplettera dina uppgifter' : 'Complete your details')}</DialogTitle>
          <DialogDescription>{saved === 'applied' ? (sv ? 'Tack! Dina uppgifter är uppdaterade, även i projektets tidigare tidslogg.' : 'Thanks! Your details are updated, including the project\'s earlier time log.') : saved ? (sv ? 'Du ändrade eller tog bort befintliga uppgifter, så projektadmin granskar dina uppgifter innan de ändras.' : 'The project administrator will review your details before updating them.') : (sv ? 'Du är incheckad. Kontrollera ditt fullständiga namn och lägg till saknad identitetsuppgift. Befintliga personnummer visas inte.' : 'You are checked in. Check your full name and add any missing identity information. Stored identity numbers are never displayed.')}</DialogDescription>
        </DialogHeader>
        {saved ? <Button onClick={onClose}>{sv ? 'Stäng' : 'Close'}</Button> : <form className="space-y-4" onSubmit={async e => {
          e.preventDefault(); setBusy(true); setError('');
          try { const r = await submit({ data: { token, employeeId, name, identity: info.identityMissing ? identity : '' } }); setIdentity(''); setSaved(r.applied ? 'applied' : 'review'); }
          catch (e) { setError(sv && e instanceof Error ? e.message : 'Could not save. Please try again.'); }
          finally { setBusy(false); }
        }}>
          <Button type="button" variant="outline" className="w-full gap-2" onClick={() => setScan(true)}><ScanLine className="h-4 w-4" />{sv ? 'ID-skanning' : 'Scan ID'}</Button>
          <div className="space-y-1.5"><Label htmlFor="completion-name">{sv ? 'Fullständigt namn' : 'Full name'}</Label><Input id="completion-name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} maxLength={200} required /></div>
          {info.identityMissing && <div className="space-y-1.5"><Label htmlFor="completion-identity">{sv ? 'Personnummer / annan identitetsuppgift' : 'Personal number / other identity information'}</Label><Input id="completion-identity" value={identity} onChange={e => setIdentity(e.target.value)} autoComplete="off" maxLength={50} /><p className="text-xs text-muted-foreground">{sv ? 'Saknar du svenskt personnummer? Ange annan identitetsuppgift, exempelvis födelsedatum.' : 'No Swedish personal number? Enter other identity information, such as date of birth.'}</p></div>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter className="gap-2"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>{sv ? 'Senare' : 'Later'}</Button><Button type="submit" disabled={busy}>{busy ? (sv ? 'Sparar…' : 'Saving…') : (sv ? 'Spara' : 'Save')}</Button></DialogFooter>
        </form>}
      </DialogContent>
    </Dialog>
    <IdScanDialog open={scan} onOpenChange={setScan} className="checkin-controls" lang={lang as never} onResult={r => { if (r.name) setName(r.name); if (info.identityMissing && r.personalNumber) setIdentity(r.personalNumber); setScan(false); }} />
  </>;
}