import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, ScanLine } from "lucide-react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { mergeResults, parseIdText, type IdScanResult } from "@/lib/id-scan-parse";

type Variant = "contrast" | "threshold" | "rot90" | "rot270";
type Source = HTMLCanvasElement | ImageBitmap;
type OcrWorker = { recognize: (img: HTMLCanvasElement) => Promise<{ data: { text?: string } }>; terminate: () => Promise<unknown> };

// Card guide: ID-1 aspect ratio, 88% of the video width, centered.
const CARD_ASPECT = 1.586;
const GUIDE_WIDTH = 0.88;

// Resize to OCR-friendly size, grayscale and stretch contrast; optionally binarize or rotate.
function prepareImage(src: Source, variant: Variant): HTMLCanvasElement {
  const rotate = variant === "rot90" || variant === "rot270";
  const scale = Math.min(3, 2000 / Math.max(src.width, src.height));
  const w = Math.round(src.width * scale), h = Math.round(src.height * scale);
  const c = document.createElement("canvas");
  c.width = rotate ? h : w; c.height = rotate ? w : h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = "high";
  if (rotate) { ctx.translate(c.width / 2, c.height / 2); ctx.rotate(variant === "rot90" ? Math.PI / 2 : -Math.PI / 2); ctx.drawImage(src, -w / 2, -h / 2, w, h); }
  else ctx.drawImage(src, 0, 0, w, h);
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

// Crop the current video frame to the on-screen card guide.
function grabCardFrame(video: HTMLVideoElement): HTMLCanvasElement | null {
  const vw = video.videoWidth, vh = video.videoHeight;
  if (!vw || !vh) return null;
  // The video is shown with object-cover in a box with the card aspect; compute visible area.
  const box = video.getBoundingClientRect();
  const boxAspect = box.width / Math.max(1, box.height);
  let sx = 0, sy = 0, sw = vw, sh = vh;
  if (vw / vh > boxAspect) { sw = vh * boxAspect; sx = (vw - sw) / 2; } else { sh = vw / boxAspect; sy = (vh - sh) / 2; }
  const gw = sw * GUIDE_WIDTH, gh = Math.min(sh * 0.95, gw / CARD_ASPECT);
  const gx = sx + (sw - gw) / 2, gy = sy + (sh - gh) / 2;
  const c = document.createElement("canvas");
  c.width = Math.round(gw); c.height = Math.round(gh);
  c.getContext("2d")!.drawImage(video, gx, gy, gw, gh, 0, 0, c.width, c.height);
  return c;
}

async function makeWorker(): Promise<OcrWorker> {
  const { createWorker, PSM } = await import("tesseract.js");
  const worker = await createWorker("swe+eng");
  await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO, preserve_interword_spaces: "1" });
  return worker as unknown as OcrWorker;
}

type Props = {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onResult: (r: IdScanResult) => void;
  className?: string;
};

export function IdScanDialog({ open, onOpenChange, onResult, className }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [mode, setMode] = useState<"live" | "photo" | "done">("live");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [preview, setPreview] = useState<string>("");
  const [result, setResult] = useState<IdScanResult | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [partial, setPartial] = useState<IdScanResult | null>(null);

  const reset = () => { setBusy(false); setPreview(""); setResult(null); setError(""); setStatus(""); setMode("live"); setPartial(null); };

  // Live scanning: stream camera, OCR the guide area repeatedly until name + personnummer are found.
  useEffect(() => {
    if (!open || mode !== "live") return;
    let cancelled = false;
    let stream: MediaStream | null = null;
    let worker: OcrWorker | null = null;
    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) { setMode("photo"); return; }
      try {
        setStatus("Startar kameran…");
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        });
        if (cancelled) return;
        const v = videoRef.current;
        if (!v) return;
        v.srcObject = stream;
        await v.play().catch(() => {});
        // Try continuous autofocus where supported.
        const track = stream.getVideoTracks()[0];
        try { await track.applyConstraints({ advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet] }); } catch { /* unsupported */ }
        setStatus("Laddar textläsaren…");
        worker = await makeWorker();
        if (cancelled) return;
        setStatus("Håll kortet inom ramen");
        let acc: IdScanResult = { name: "", personalNumber: "" };
        let i = 0;
        while (!cancelled) {
          const frame = videoRef.current && grabCardFrame(videoRef.current);
          if (frame) {
            const variant: Variant = i % 2 === 0 ? "contrast" : "threshold";
            const { data } = await worker.recognize(prepareImage(frame, variant));
            if (cancelled) break;
            acc = mergeResults(acc, parseIdText(data.text ?? ""));
            i++;
            if (acc.name && acc.personalNumber) {
              navigator.vibrate?.(80);
              setResult(acc); setMode("done"); setStatus("");
              break;
            }
            setPartial(acc);
            setStatus(acc.personalNumber || acc.name ? "Hittade en del – håll stilla…" : "Håll kortet inom ramen");
            if (i >= 24) { // ~ half a minute without full match: let user confirm what we have
              setResult(acc); setMode("done"); setStatus("");
              setError("Kunde inte läsa allt. Komplettera uppgifterna nedan eller försök igen.");
              break;
            }
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      } catch {
        if (!cancelled) { setStatus(""); setError("Kameran kunde inte startas. Tillåt kameran eller ta ett foto i stället."); setMode("photo"); }
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
      void worker?.terminate();
    };
  }, [open, mode, attempt]);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(""); setResult(null);
    setPreview(URL.createObjectURL(file));
    setBusy(true);
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
      const worker = await makeWorker();
      let parsed: IdScanResult = { name: "", personalNumber: "" };
      try {
        for (const variant of ["contrast", "threshold", "rot90", "rot270"] as const) {
          const { data } = await worker.recognize(prepareImage(bmp, variant));
          parsed = mergeResults(parsed, parseIdText(data.text ?? ""));
          if (parsed.name && parsed.personalNumber) break;
        }
      } finally {
        await worker.terminate();
        bmp.close?.();
      }
      setResult(parsed); setMode("done");
      if (!parsed.name && !parsed.personalNumber) setError("Kunde inte läsa uppgifterna. Håll kortet plant, fyll bilden med kortet och undvik reflexer – eller fyll i manuellt.");
    } catch {
      setError("Skanningen misslyckades. Försök igen eller fyll i manuellt.");
      setResult({ name: "", personalNumber: "" }); setMode("done");
    } finally {
      setBusy(false);
    }
  }

  const retryLive = () => { setPartial(null); setResult(null); setError(""); setPreview(""); setMode("live"); setAttempt((a) => a + 1); };

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }}>
      <DialogContent className={`max-w-md max-h-[90vh] overflow-y-auto rounded-md ${className ?? ""}`}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><ScanLine className="h-5 w-5" /> ID-skanning</DialogTitle>
          <DialogDescription>Håll kortet plant inom ramen i bra ljus utan reflexer – uppgifterna läses av automatiskt. Bilden tolkas i telefonen och sparas inte.</DialogDescription>
        </DialogHeader>

        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden"
          onChange={(e) => { void handleFile(e.target.files?.[0]); e.target.value = ""; }} />

        {mode === "live" && (
          <div className="relative w-full overflow-hidden rounded-md border border-border bg-foreground" style={{ aspectRatio: "4 / 3" }}>
            <video ref={videoRef} playsInline muted autoPlay className="h-full w-full object-cover" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="rounded-lg border-2 border-primary shadow-[0_0_0_9999px_hsl(0_0%_0%/0.45)]"
                style={{ width: `${GUIDE_WIDTH * 100}%`, aspectRatio: String(CARD_ASPECT) }} />
            </div>
            {status && (
              <p className="absolute inset-x-0 bottom-2 mx-auto w-fit rounded-md bg-background/90 px-3 py-1 text-xs text-foreground flex items-center gap-2">
                <Loader2 className="h-3 w-3 animate-spin" /> {status}
              </p>
            )}
          </div>
        )}

        {mode === "photo" && !preview && (
          <button type="button" onClick={() => fileRef.current?.click()}
            className="flex aspect-[1.6] w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-border bg-muted/40 text-sm text-muted-foreground">
            <Camera className="h-8 w-8" />
            Placera ID-kortet i bild och tryck här
          </button>
        )}
        {preview && mode !== "live" && <img src={preview} alt="Fotograferat ID-kort" className="w-full rounded-md border border-border object-contain max-h-48" />}

        {busy && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Läser kortet…</p>}
        {error && <p className="text-sm text-destructive">{error}</p>}

        {result && !busy && mode === "done" && (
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
          {mode === "live" && <Button variant="outline" onClick={() => setMode("photo")}>Ta foto i stället</Button>}
          {mode === "live" && partial?.name && (
            <Button variant="outline" onClick={() => { setResult(partial); setMode("done"); setStatus(""); }}>Fortsätt utan personnummer</Button>
          )}
          {mode !== "live" && !busy && <Button variant="outline" onClick={retryLive}>Skanna igen</Button>}
          {mode === "photo" && preview && !busy && <Button variant="outline" onClick={() => fileRef.current?.click()}>Ta ny bild</Button>}
          <Button disabled={!result || busy || mode === "live"} onClick={() => { if (result) { onResult(result); onOpenChange(false); reset(); } }}>Använd uppgifter</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
