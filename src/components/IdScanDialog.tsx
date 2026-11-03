import { useRef, useState } from "react";
import { Camera, Loader2, ScanLine } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { mergeResults, parseIdText, type IdScanResult } from "@/lib/id-scan-parse";

type Variant = "contrast" | "threshold" | "rot90" | "rot270";

// Resize to OCR-friendly size, grayscale and stretch contrast; optionally binarize or rotate.
async function prepareImage(file: File, variant: Variant): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
  const rotate = variant === "rot90" || variant === "rot270";
  const scale = Math.min(3, 2000 / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const c = document.createElement("canvas");
  c.width = rotate ? h : w; c.height = rotate ? w : h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  if (rotate) { ctx.translate(c.width / 2, c.height / 2); ctx.rotate(variant === "rot90" ? Math.PI / 2 : -Math.PI / 2); ctx.drawImage(bmp, -w / 2, -h / 2, w, h); }
  else ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) { const g = ((d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000) | 0; d[i] = g; hist[g]++; }
  const total = d.length / 4;
  let lo = 0, hi = 255, acc = 0;
  while (lo < 255 && (acc += hist[lo]) < total * 0.02) lo++;
  acc = 0; while (hi > 0 && (acc += hist[hi]) < total * 0.02) hi--;
  const range = Math.max(1, hi - lo);
  let thr = 128;
  if (variant === "threshold") {
    let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sumB = 0, wB = 0, best = 0;
    for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = total - wB; if (!wF) break; sumB += t * hist[t]; const mB = sumB / wB, mF = (sum - sumB) / wF; const v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; thr = t; } }
  }
  for (let i = 0; i < d.length; i += 4) {
    let g = d[i];
    g = variant === "threshold" ? (g > thr ? 255 : 0) : Math.max(0, Math.min(255, ((g - lo) * 255) / range));
    d[i] = d[i + 1] = d[i + 2] = g;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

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
          <DialogDescription>Fotografera kortet rakt ovanifrån så att det fyller bilden, i bra ljus utan reflexer. Bilden tolkas i telefonen och sparas inte.</DialogDescription>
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
