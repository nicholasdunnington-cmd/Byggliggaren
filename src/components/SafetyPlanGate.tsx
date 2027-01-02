import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { openSafetyPlan, acceptSafetyPlan } from "@/lib/safety-plan.functions";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { ExternalLink, Loader2 } from "lucide-react";
import { workerPagesDict } from "@/lib/worker-pages-i18n";

export function SafetyPlanGate({ token, employeeId, employeeName, version, filename, lang = "sv", onClose, onAccepted }: {
  token: string; employeeId: string; employeeName: string; version: string; filename: string; lang?: string; onClose: () => void; onAccepted: () => void;
}) {
  const open = useServerFn(openSafetyPlan);
  const accept = useServerFn(acceptSafetyPlan);
  const [url, setUrl] = useState("");
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Follows the language chosen on the check-in page; the server's own reason is Swedish, so other languages get the translated message.
  const t = workerPagesDict(lang);
  const reason = (err: unknown, fallback: string) => (lang === "sv" && err instanceof Error && err.message ? err.message : fallback);
  async function readPlan() {
    setBusy(true); setError("");
    try {
      const result = await open({ data: { token, employeeId } });
      if (result.version !== version) { setError(t.planChanged); return; }
      setUrl(result.url);
    } catch (err) { setError(reason(err, t.planOpenFailed)); }
    finally { setBusy(false); }
  }
  async function confirm() {
    if (!checked || busy) return;
    setBusy(true); setError("");
    try {
      if (!url) {
        const result = await open({ data: { token, employeeId } });
        if (result.version !== version) { setError(t.planChanged); return; }
      }
      await accept({ data: { token, employeeId, version, accepted: true } }); onAccepted(); }
    catch (err) { setError(reason(err, t.planSaveFailed)); }
    finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={(v) => { if (!v && !busy) onClose(); }}>
    <DialogContent className="checkin-controls max-w-md max-h-[90dvh] overflow-y-auto rounded-md">
      <DialogHeader><DialogTitle>{t.planTitle}</DialogTitle><DialogDescription>{employeeName}</DialogDescription></DialogHeader>
      <p className="text-sm text-muted-foreground">{t.planIntro}</p>
      <p className="break-words text-sm">{filename}</p>
      {!url ? <Button variant="outline" onClick={readPlan} disabled={busy}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-2 h-4 w-4" />} {t.planFetch}</Button> : <Button asChild variant="outline"><a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" /> {t.planRead}</a></Button>}
      <label className="flex items-start gap-3 text-sm"><Checkbox checked={checked} disabled={busy} onCheckedChange={(v) => setChecked(v === true)} /><span>{t.planConfirm}</span></label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button disabled={!checked || busy} onClick={confirm}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {t.planAccept}</Button>
    </DialogContent>
  </Dialog>;
}
