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
  const [lang, setLang] = useState<"sv" | "en">("sv");
  const t = T[lang];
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
      <DialogHeader><DialogTitle>{t.title}</DialogTitle><DialogDescription>{employeeName}</DialogDescription></DialogHeader>
      <div className="flex gap-2" role="group" aria-label="Språk / Language">{(["sv", "en"] as const).map((l) => <Button key={l} type="button" size="sm" variant={lang === l ? "default" : "outline"} aria-pressed={lang === l} onClick={() => setLang(l)}>{l === "sv" ? "Svenska" : "English"}</Button>)}</div>
      <p className="text-sm text-muted-foreground">{t.intro}</p>
      <p className="break-words text-sm">{filename}</p>
      {!url ? <Button variant="outline" onClick={readPlan} disabled={busy}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ExternalLink className="mr-2 h-4 w-4" />} {t.fetch}</Button> : <Button asChild variant="outline"><a href={url} target="_blank" rel="noopener noreferrer" onClick={() => setOpened(true)}><ExternalLink className="mr-2 h-4 w-4" /> {t.read}</a></Button>}
      <label className="flex items-start gap-3 text-sm"><Checkbox checked={checked} disabled={busy} onCheckedChange={(v) => setChecked(v === true)} /><span>{t.confirm}</span></label>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button disabled={!checked || busy} onClick={confirm}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {t.accept}</Button>
    </DialogContent>
  </Dialog>;
}

const T = {
  sv: { title: "Godkänn arbetsmiljöplanen", intro: "Läs planen innan du checkar in. Ditt godkännande sparas med namn, företag och klockslag.", fetch: "Hämta arbetsmiljöplanen", read: "Läs arbetsmiljöplanen", confirm: "Jag har läst och tagit del av arbetsmiljöplanen.", accept: "Godkänn och fortsätt" },
  en: { title: "Accept the site safety plan", intro: "Read the safety plan before you check in. Your acceptance is saved with your name, company and time.", fetch: "Get the safety plan", read: "Read the safety plan", confirm: "I have read and understood the site safety plan (arbetsmiljöplan).", accept: "Accept and continue" },
} as const;
