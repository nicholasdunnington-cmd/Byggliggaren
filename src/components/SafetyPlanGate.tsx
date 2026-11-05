import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { openSafetyPlan, acceptSafetyPlan } from "@/lib/safety-plan.functions";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { ExternalLink, Loader2 } from "lucide-react";

export function SafetyPlanGate({ token, employeeId, employeeName, version, filename, onClose, onAccepted }: {
  token: string; employeeId: string; employeeName: string; version: string; filename: string; onClose: () => void; onAccepted: () => void;
}) {
  const open = useServerFn(openSafetyPlan);
  const accept = useServerFn(acceptSafetyPlan);
  const [url, setUrl] = useState("");
  const [checked, setChecked] = useState(false);
  const [opened, setOpened] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function readPlan() {
    setBusy(true); setError("");
    try {
      const result = await open({ data: { token, employeeId } });
      if (result.version !== version) throw new Error("Planen har ändrats. Stäng rutan och försök igen.");
      setUrl(result.url);
    } catch (err) { setError(err instanceof Error ? err.message : "Kunde inte öppna planen"); }
    finally { setBusy(false); }
  }
  async function confirm() {
    if (!checked || busy) return;
    setBusy(true); setError("");
    try {
      if (!url) {
        const result = await open({ data: { token, employeeId } });
        if (result.version !== version) throw new Error("Planen har ändrats. Stäng rutan och försök igen.");
      }
      await accept({ data: { token, employeeId, version, accepted: true } }); onAccepted(); }
    catch (err) { setError(err instanceof Error ? err.message : "Kunde inte spara godkännandet"); }
    finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={(v) => { if (!v && !busy) onClose(); }}>
    <DialogContent className="checkin-controls max-w-md max-h-[90dvh] overflow-y-auto rounded-md">
      <DialogHeader><DialogTitle>Godkänn arbetsmiljöplanen</DialogTitle><DialogDescription>{employeeName}</DialogDescription></DialogHeader>
      <p className="break-words text-sm">{filename}</p>
      {!url ? <Button variant="outline" onClick={readPlan} disabled={busy}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-2 h-4 w-4" />} Hämta arbetsmiljöplanen</Button> : <Button asChild variant="outline"><a href={url} target="_blank" rel="noopener noreferrer" onClick={() => setOpened(true)}><ExternalLink className="mr-2 h-4 w-4" /> Läs arbetsmiljöplanen</a></Button>}
      <label className="flex items-start gap-3 text-sm"><Checkbox checked={checked} disabled={busy} onCheckedChange={(v) => setChecked(v === true)} /><span>Jag har läst och tagit del av arbetsmiljöplanen.</span></label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button disabled={!checked || busy} onClick={confirm}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Godkänn och fortsätt</Button>
    </DialogContent>
  </Dialog>;
}