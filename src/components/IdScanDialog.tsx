import type { Lang } from "@/lib/checkin-i18n";
import { idScanDict } from "@/lib/id-scan-i18n";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Camera, Check, Flashlight, Loader2, ScanLine, ShieldCheck } from "lucide-react";
import { setTorch, torchSupported } from "@/lib/camera-torch";
import { scanDict } from "@/lib/qr-scan-i18n";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { mergeResults, parseIdText, type IdScanResult } from "@/lib/id-scan-parse";
import { getSiteBrand } from "@/lib/site-brand";
import { useFormViewport } from "@/hooks/use-form-viewport";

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
  lang?: Lang;
};

export function IdScanDialog({ open, onOpenChange, onResult, className, lang = "sv" }: Props) {
  const brand = getSiteBrand();
  const compact = brand !== "pizza";
  const t = useMemo(() => idScanDict(lang, compact), [lang, compact]);
  const formViewport = useFormViewport(compact && open);
  const fieldId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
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
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const [torchAvailable, setTorchAvailable] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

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
        setStatus(t.starting);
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
        trackRef.current = track ?? null;
        setTorchAvailable(torchSupported(track));
        try { await track.applyConstraints({ advanced: [{ focusMode: "continuous" } as MediaTrackConstraintSet] }); } catch { /* unsupported */ }
        setStatus(t.loadingReader);
        worker = await makeWorker();
        if (cancelled) return;
        setStatus(compact ? t.reading : t.holdCard);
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
            setStatus(acc.personalNumber || acc.name ? t.foundPartial : compact ? t.reading : t.holdCard);
            if (i >= 24) { // ~ half a minute without full match: let user confirm what we have
              setResult(acc); setMode("done"); setStatus("");
              setError(t.partialRead);
              break;
            }
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      } catch {
        if (!cancelled) { setStatus(""); setError(t.cameraFailed); setMode("photo"); }
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
      trackRef.current = null;
      setTorchAvailable(false);
      setTorchOn(false);
      void worker?.terminate();
    };
  }, [open, mode, attempt, t, compact]);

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
      if (!parsed.name && !parsed.personalNumber) setError(t.readFailed);
    } catch {
      setError(t.scanFailed);
      setResult({ name: "", personalNumber: "" }); setMode("done");
    } finally {
      setBusy(false);
    }
  }

  const retryLive = () => { setPartial(null); setResult(null); setError(""); setPreview(""); setMode("live"); setAttempt((a) => a + 1); };
  const useResult = (value: IdScanResult) => { onResult(value); onOpenChange(false); reset(); };

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }}>
      <DialogContent
        ref={dialogRef}
        style={formViewport}
        onOpenAutoFocus={compact ? (event) => { event.preventDefault(); dialogRef.current?.focus({ preventScroll: true }); } : undefined}
        className={`${compact ? `id-scan-dialog gap-5 max-h-[calc(100dvh-1rem)] p-4 sm:p-6 ${brand === "personalloggen" ? "theme-loggen" : ""}` : "max-h-[90vh]"} max-w-md overflow-y-auto rounded-md ${className ?? ""}`}
        dir={lang === "ar" ? "rtl" : "ltr"}
      >
        <DialogHeader className={compact ? "gap-1 space-y-0 text-start pr-9" : undefined}>
          <DialogTitle className={compact ? "text-xl leading-snug tracking-normal" : "flex items-center gap-2"}>
            {!compact && <ScanLine className="h-5 w-5" />} {t.title}
          </DialogTitle>
          <DialogDescription className={compact ? "leading-relaxed" : undefined}>{compact && mode === "done" ? t.verify : t.desc}</DialogDescription>
        </DialogHeader>

        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden"
          onChange={(e) => { void handleFile(e.target.files?.[0]); e.target.value = ""; }} />

        {mode === "live" && (
          <div className={`relative aspect-[4/3] w-full overflow-hidden rounded-md ${compact ? "id-scan-camera" : "border border-border bg-foreground"}`} aria-busy={Boolean(status)}>
            <video ref={videoRef} playsInline muted autoPlay className="h-full w-full object-cover" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
              {compact ? <div className="id-scan-guide">
                <span className="id-scan-corner left-0 top-0 rounded-tl-md border-l-2 border-t-2" />
                <span className="id-scan-corner right-0 top-0 rounded-tr-md border-r-2 border-t-2" />
                <span className="id-scan-corner bottom-0 left-0 rounded-bl-md border-b-2 border-l-2" />
                <span className="id-scan-corner bottom-0 right-0 rounded-br-md border-b-2 border-r-2" />
              </div> : <div className="id-scan-legacy-guide rounded-lg border-2 border-primary" />}
            </div>
            {torchAvailable && (
              <button type="button" className="scan-torch" aria-pressed={torchOn} aria-label={scanDict(lang).torch}
                onClick={() => { void setTorch(trackRef.current, !torchOn, torchOn).then(setTorchOn); }}>
                <Flashlight className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
            {status && (
              <p role="status" className={compact ? "id-scan-status absolute inset-x-3 bottom-3 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center justify-center gap-2 rounded-md px-3 py-2 text-xs" : "absolute inset-x-0 bottom-2 mx-auto w-fit rounded-md bg-background/90 px-3 py-1 text-xs text-foreground flex items-center gap-2"}>
                <Loader2 className={`${compact ? "h-3.5 w-3.5 shrink-0" : "h-3 w-3"} animate-spin motion-reduce:animate-none`} aria-hidden="true" /> <span>{status}</span>
              </p>
            )}
          </div>
        )}

        {mode === "photo" && !preview && (
          <Button type="button" variant="ghost" onClick={() => fileRef.current?.click()}
            className={`flex h-auto aspect-[1.6] w-full flex-col items-center justify-center rounded-md border bg-muted/40 whitespace-normal text-sm text-muted-foreground ${compact ? "gap-3 border-border [&_svg]:size-7" : "gap-2 border-2 border-dashed border-border [&_svg]:size-8"}`}>
            <Camera aria-hidden="true" />
            {t.tapToPhoto}
          </Button>
        )}
        {preview && mode !== "live" && <img src={preview} alt={t.photoAlt} className="w-full rounded-md border border-border object-contain max-h-48" />}

        {busy && <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" /> {t.reading}</p>}
        {error && <p role="alert" className={`text-sm text-destructive ${compact ? "leading-relaxed" : ""}`}>{error}</p>}

        {result && !busy && mode === "done" && (
          <div className={compact ? "space-y-4" : "space-y-3"}>
            {compact ? result.name && result.personalNumber && !error && <p role="status" className="flex items-center gap-2 text-sm text-foreground"><Check className="h-4 w-4 text-success" aria-hidden="true" />{t.detailsFound}</p> : <p className="text-xs text-muted-foreground">{t.verify}</p>}
            <div>
              <label htmlFor={`${fieldId}-name`} className={`block text-sm font-medium ${compact ? "mb-1.5" : "mb-1"}`}>{t.name}</label>
              <Input id={`${fieldId}-name`} className={compact ? "h-11 text-base" : undefined} autoComplete="name" value={result.name} onChange={(e) => setResult({ ...result, name: e.target.value })} />
            </div>
            <div>
              <label htmlFor={`${fieldId}-pnr`} className={`block text-sm font-medium ${compact ? "mb-1.5" : "mb-1"}`}>{t.pnr}</label>
              <Input id={`${fieldId}-pnr`} className={compact ? "h-11 text-base" : undefined} value={result.personalNumber} inputMode="numeric" onChange={(e) => setResult({ ...result, personalNumber: e.target.value })} />
            </div>
          </div>
        )}

        {compact ? <div data-slot="scan-actions" className="flex flex-col gap-2">
          {mode === "done" && <Button disabled={!result || busy} onClick={() => { if (result) useResult(result); }}>{t.use}</Button>}
          <div className="grid grid-cols-2 gap-2">
            {mode === "live" ? <Button type="button" variant="ghost" className="text-muted-foreground" onClick={() => setMode("photo")}><Camera aria-hidden="true" />{t.takePhoto}</Button>
              : <Button type="button" variant="ghost" disabled={busy} className="text-muted-foreground" onClick={retryLive}>{t.scanAgain}</Button>}
            <Button type="button" variant="ghost" disabled={busy} className="text-muted-foreground" onClick={() => useResult(result ?? partial ?? { name: "", personalNumber: "" })}>{t.manual}</Button>
          </div>
          {mode === "live" && partial?.name && <Button variant="ghost" className="text-muted-foreground" onClick={() => { setResult(partial); setMode("done"); setStatus(""); }}>{t.continueNoPnr}</Button>}
          {mode === "photo" && preview && !busy && <Button variant="ghost" className="text-muted-foreground" onClick={() => fileRef.current?.click()}>{t.newPhoto}</Button>}
          <p className="mt-1 flex items-start justify-center gap-1.5 text-center text-xs leading-relaxed text-muted-foreground"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span>{t.privacy}</span></p>
        </div> : <DialogFooter className="gap-2">
          {mode === "live" && <Button variant="outline" onClick={() => setMode("photo")}>{t.takePhoto}</Button>}
          {mode === "live" && partial?.name && (
            <Button variant="outline" onClick={() => { setResult(partial); setMode("done"); setStatus(""); }}>{t.continueNoPnr}</Button>
          )}
          {mode !== "live" && !busy && <Button variant="outline" onClick={retryLive}>{t.scanAgain}</Button>}
          {mode === "photo" && preview && !busy && <Button variant="outline" onClick={() => fileRef.current?.click()}>{t.newPhoto}</Button>}
          <Button disabled={!result || busy || mode === "live"} onClick={() => { if (result) useResult(result); }}>{t.use}</Button>
        </DialogFooter>
        }
      </DialogContent>
    </Dialog>
  );
}
