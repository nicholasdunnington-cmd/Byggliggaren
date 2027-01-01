import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { recordWorkerCompletionReminder, submitWorkerCompletion } from '@/lib/data-quality.functions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { FormDialogContent } from '@/components/FormDialogContent';
import { IdScanDialog } from '@/components/IdScanDialog';
import { Check, ScanLine } from 'lucide-react';
import { getSiteBrand } from '@/lib/site-brand';
import { DICTS, type Lang } from '@/lib/checkin-i18n';
import { idScanDict } from '@/lib/id-scan-i18n';
import { workerDict } from '@/lib/worker-i18n';

export function WorkerCompletionDialog({ token, employeeId, info, lang, onClose }: { token: string; employeeId: string; info: { name: string; identityMissing: boolean; missing: string[] }; lang: string; onClose: () => void }) {
  const sv = lang === 'sv';
  const w = workerDict(lang);
  const site = getSiteBrand();
  const base = (DICTS as Record<string, (typeof DICTS)[Lang] | undefined>)[lang] ?? DICTS.sv;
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
      <FormDialogContent data-site={site} className={`worker-completion checkin-controls max-w-md max-h-[90dvh] overflow-y-auto rounded-md ${site === 'personalloggen' ? 'theme-loggen' : ''}`}>
        <DialogHeader className="gap-2 text-start">
          {saved && <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary"><Check className="h-6 w-6" /></span>}
          <DialogTitle className="leading-tight">{saved === 'applied' ? (w.savedTitle) : saved ? (w.submittedTitle) : (w.completeTitle)}</DialogTitle>
          <DialogDescription>{saved === 'applied' ? (w.savedBody) : saved ? (w.reviewPendingBody) : (w.completeBody)}</DialogDescription>
        </DialogHeader>
        {saved ? <DialogFooter><Button className="w-full min-h-11 rounded-md shadow-none" onClick={onClose}>{w.close}</Button></DialogFooter> : <form className="space-y-4" onSubmit={async e => {
          e.preventDefault(); setBusy(true); setError('');
          try { const r = await submit({ data: { token, employeeId, name, identity: info.identityMissing ? identity : '' } }); setIdentity(''); setSaved(r.applied ? 'applied' : 'review'); }
          catch (e) { setError(sv && e instanceof Error ? e.message : w.couldNotSave); }
          finally { setBusy(false); }
        }}>
          <Button type="button" variant="outline" className="w-full gap-2" onClick={() => setScan(true)}><ScanLine className="h-4 w-4" />{idScanDict(lang as Lang).title}</Button>
          <div className="space-y-1.5"><Label htmlFor="completion-name">{w.fullName}</Label><Input id="completion-name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} maxLength={200} required /></div>
          {info.identityMissing && <div className="space-y-1.5"><Label htmlFor="completion-identity">{w.identityLabel}</Label><Input id="completion-identity" value={identity} onChange={e => setIdentity(e.target.value)} autoComplete="off" maxLength={50} /><p className="text-xs text-muted-foreground">{w.identityHint}</p></div>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <DialogFooter className="gap-2"><Button type="button" variant="outline" disabled={busy} onClick={onClose}>{w.later}</Button><Button type="submit" disabled={busy}>{busy ? base.saving : base.save}</Button></DialogFooter>
        </form>}
      </FormDialogContent>
    </Dialog>
    <IdScanDialog open={scan} onOpenChange={setScan} className="checkin-controls" lang={lang as never} onResult={r => { if (r.name) setName(r.name); if (info.identityMissing && r.personalNumber) setIdentity(r.personalNumber); setScan(false); }} />
  </>;
}