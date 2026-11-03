import { useRef, useState } from "react";
import { Camera, Loader2, ScanLine } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseIdText, type IdScanResult } from "@/lib/id-scan-parse";

type Props = {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onResult: (r: IdScanResult) => void;
  className?: string;
};

export function IdScanDialog({ open, onOpenChange, onResult, className }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string>("");
  const [result, setResult] = useState<IdScanResult | null>(null);
  const [error, setError] = useState("");

  const reset = () => { setBusy(false); setPreview(""); setResult(null); setError(""); };

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError("");
    setResult(null);
    setPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      const { createWorker, PSM } = await import("tesseract.js");
      const worker = await createWorker("swe+eng");
      let parsed: IdScanResult = { name: "", personalNumber: "" };
      try {
        await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO, preserve_interword_spaces: "1" });
        // Try enhanced image first, then threshold and rotated variants until both fields are found.
        for (const variant of ["contrast", "threshold", "rot90", "rot270"] as const) {
          const img = await prepareImage(file, variant);
          const { data } = await worker.recognize(img);
          parsed = mergeResults(parsed, parseIdText(data.text ?? ""));
          if (parsed.name && parsed.personalNumber) break;
        }
      } finally {
        await worker.terminate();
      }
      setResult(parsed);
      if (!parsed.name && !parsed.personalNumber) setError("Kunde inte läsa uppgifterna. Håll kortet plant, fyll bilden med kortet och undvik reflexer – eller fyll i manuellt.");
    } catch {
      setError("Skanningen misslyckades. Försök igen eller fyll i manuellt.");
      setResult({ name: "", personalNumber: "" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }}>
      <DialogContent className={`max-w-md max-h-[90vh] overflow-y-auto rounded-md ${className ?? ""}`}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><ScanLine className="h-5 w-5" /> ID-skanning</DialogTitle>
          <DialogDescription>Fotografera ID-kort eller legitimation. Bilden tolkas i telefonen och sparas inte.</DialogDescription>
        </DialogHeader>

        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden"
          onChange={(e) => { void handleFile(e.target.files?.[0]); e.target.value = ""; }} />

        {preview ? (
          <img src={preview} alt="Fotograferat ID-kort" className="w-full rounded-md border border-border object-contain max-h-48" />
        ) : (
          <button type="button" onClick={() => fileRef.current?.click()}
            className="flex aspect-[1.6] w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-border bg-muted/40 text-sm text-muted-foreground">
            <Camera className="h-8 w-8" />
            Placera ID-kortet i bild och tryck här
          </button>
        )}

        {busy && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Läser kortet…</p>}
        {error && <p className="text-sm text-destructive">{error}</p>}

        {result && !busy && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">Kontrollera att uppgifterna stämmer innan du fortsätter.</p>
            <div>
              <label className="block text-sm font-medium mb-1">Namn</label>
              <Input value={result.name} onChange={(e) => setResult({ ...result, name: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Personnummer</label>
              <Input value={result.personalNumber} inputMode="numeric" onChange={(e) => setResult({ ...result, personalNumber: e.target.value })} />
            </div>
          </div>
        )}

        <DialogFooter className="gap-2">
          {preview && !busy && <Button variant="outline" onClick={() => fileRef.current?.click()}>Ta ny bild</Button>}
          <Button disabled={!result || busy} onClick={() => { if (result) { onResult(result); onOpenChange(false); reset(); } }}>Använd uppgifter</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
