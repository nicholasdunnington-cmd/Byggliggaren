import { useCallback, useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Camera, X, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import jsQR from "jsqr";
import { reportError } from "@/lib/error-reporter";

// Optional native detector (Chrome/Android). iOS Safari lacks this — we use jsQR as fallback.
type DetectedBarcode = { rawValue: string };
type BarcodeDetectorCtor = new (opts: { formats: string[] }) => {
  detect: (source: CanvasImageSource) => Promise<DetectedBarcode[]>;
};
type CameraState = "idle" | "starting" | "scanning";

function isSafari() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return /Safari/.test(ua) && !/Chrom(e|ium)|Edg|OPR|FxiOS|CriOS/.test(ua);
}

export function QrScanButton({
  className,
  label,
  dialogTitle,
  aimHint,
  cameraError,
  cameraInfo,
}: {
  className?: string;
  label?: string;
  dialogTitle?: string;
  aimHint?: string;
  cameraError?: string;
  noDetectorError?: string;
  cameraInfo?: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameraState, setCameraState] = useState<CameraState>("idle");
  const [manualValue, setManualValue] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const scanRunRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const cleanupCamera = useCallback(() => {
    scanRunRef.current += 1;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraState("idle");
  }, []);

  const handleValue = useCallback(
    (value: string) => {
      try {
        const trimmed = value.trim();
        const normalized = trimmed.startsWith("http") || trimmed.startsWith("/")
          ? trimmed
          : `/checkin/${trimmed}`;
        const url = new URL(normalized, window.location.origin);
        const sameOrigin =
          url.origin === window.location.origin ||
          url.hostname.endsWith("byggliggaren.com") ||
          url.hostname.endsWith("byggliggaren.lovable.app");
        if (sameOrigin && url.pathname.startsWith("/checkin/")) {
          cleanupCamera();
          setOpen(false);
          window.location.href = url.pathname + url.search;
          return;
        }
        toast.error("QR-koden verkar inte vara en Byggliggaren-incheckning.");
      } catch {
        toast.error("Kunde inte läsa QR-koden.");
      }
    },
    [cleanupCamera],
  );

  const startCamera = useCallback(async () => {
    cleanupCamera();
    const runId = scanRunRef.current + 1;
    scanRunRef.current = runId;
    setError(null);
    setCameraState("starting");
    canvasRef.current = document.createElement("canvas");

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("no-getusermedia");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (runId !== scanRunRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) return;
      video.srcObject = stream;
      video.setAttribute("playsinline", "true");
      video.setAttribute("webkit-playsinline", "true");
      video.muted = true;
      await video.play().catch(() => undefined);
      setCameraState("scanning");

      const Ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
      let detector: InstanceType<BarcodeDetectorCtor> | null = null;
      try {
        detector = Ctor ? new Ctor({ formats: ["qr_code"] }) : null;
      } catch {
        detector = null;
      }

      const tick = async () => {
        if (runId !== scanRunRef.current) return;
        const v = videoRef.current;
        if (!v || v.readyState < 2 || v.videoWidth === 0) {
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
        try {
          if (detector) {
            const codes = await detector.detect(v).catch(() => []);
            const value = codes[0]?.rawValue;
            if (value) return handleValue(value);
          }

          const c = canvasRef.current!;
          const maxSide = 900;
          const scale = Math.min(1, maxSide / Math.max(v.videoWidth, v.videoHeight));
          const w = (c.width = Math.max(1, Math.round(v.videoWidth * scale)));
          const h = (c.height = Math.max(1, Math.round(v.videoHeight * scale)));
          const ctx = c.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(v, 0, 0, w, h);
            const img = ctx.getImageData(0, 0, w, h);
            const result = jsQR(img.data, w, h, { inversionAttempts: "attemptBoth" });
            if (result?.data) return handleValue(result.data);
          }
        } catch {
          /* per-frame errors are fine */
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch (err: any) {
      setCameraState("idle");
      const name = err?.name || "";
      void reportError({
        message: "QR camera start failed",
        source: "qr-scanner",
        reason: `${name || "unknown"}: ${err?.message ?? ""}`.slice(0, 1000),
        stack: err?.stack ?? null,
      });
      if (name === "NotAllowedError" || name === "SecurityError") {
        setError(
          "Kameraåtkomst nekad. Tillåt kameran för Byggliggaren i webbläsarens/systemets inställningar och försök igen. På iPhone: Inställningar → Safari/Byggliggaren → Kamera → Tillåt.",
        );
      } else if (name === "NotFoundError" || name === "OverconstrainedError") {
        setError("Ingen kamera hittades på enheten.");
      } else if (name === "NotReadableError") {
        setError("Kameran används av en annan app. Stäng andra kameraappar och försök igen.");
      } else {
        setError(
          cameraError ??
            "Kunde inte öppna kameran. Tryck på Starta kamera igen, kontrollera kameraåtkomst, eller ta ett foto av QR-koden nedan.",
        );
      }
    }
  }, [cameraError, cleanupCamera, handleValue]);

  useEffect(() => {
    if (!open) {
      cleanupCamera();
      return;
    }
    // Safari (macOS/iOS) requires getUserMedia to run inside a user gesture.
    // Auto-starting there throws NotAllowedError, so we wait for the button tap.
    if (isSafari()) return cleanupCamera;
    const timer = window.setTimeout(() => {
      void startCamera();
    }, 150);
    return () => {
      window.clearTimeout(timer);
      cleanupCamera();
    };
  }, [open, startCamera, cleanupCamera]);

  async function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const bitmap = await loadImageBitmap(file);
      const c = document.createElement("canvas");
      const maxSide = 1400;
      const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      c.width = Math.max(1, Math.round(bitmap.width * scale));
      c.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = c.getContext("2d")!;
      ctx.drawImage(bitmap, 0, 0, c.width, c.height);
      const img = ctx.getImageData(0, 0, c.width, c.height);
      const result = jsQR(img.data, c.width, c.height, { inversionAttempts: "attemptBoth" });
      if (result?.data) {
        handleValue(result.data);
      } else {
        toast.error("Ingen QR-kod hittades i bilden. Prova ett tydligare foto.");
      }
    } catch (err: any) {
      void reportError({
        message: "QR image decode failed",
        source: "qr-scanner",
        reason: err?.message ?? null,
        stack: err?.stack ?? null,
      });
      toast.error("Kunde inte läsa bilden.");
    }
  }

  function onManualSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!manualValue.trim()) return;
    handleValue(manualValue);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          "w-full flex items-center justify-center gap-3 h-12 rounded-lg bg-foreground text-background font-semibold text-sm hover:bg-foreground/90 active:scale-[0.98] transition-all shadow-sm " +
          (className ?? "")
        }
      >
        <Camera className="h-5 w-5" />
        {label ?? "Skanna QR-kod med kameran"}
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden">
          <DialogHeader className="px-4 pt-4">
            <DialogTitle className="flex items-center gap-2">
              <Camera className="h-4 w-4" /> {dialogTitle ?? "Skanna incheckningskod"}
            </DialogTitle>
          </DialogHeader>
          {cameraInfo && (
            <div className="px-4 py-2 bg-muted/50 border-b border-border">
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Camera className="h-3.5 w-3.5 shrink-0" />
                {cameraInfo}
              </p>
            </div>
          )}
          <div className="relative bg-black aspect-square">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="absolute inset-0 h-full w-full object-cover"
            />
            {cameraState !== "scanning" && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/55 px-6 text-center text-sm text-white">
                {cameraState === "starting"
                  ? "Öppnar kamera…"
                  : "Om kamerabilden är svart: tryck Starta kamera nedan."}
              </div>
            )}
            <div className="pointer-events-none absolute inset-8 border-2 border-white/80 rounded-lg" />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute top-2 right-2 h-9 w-9 inline-flex items-center justify-center rounded-full bg-black/50 text-white"
              aria-label="Stäng"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="px-4 py-3 space-y-3">
            <div className="text-xs text-muted-foreground">
              {error ??
                (cameraState === "scanning"
                  ? aimHint ?? "Rikta kameran mot QR-koden på incheckningsskylten."
                  : "Tryck Starta kamera om appen inte redan visar kamerabilden.")}
            </div>
            {cameraState !== "scanning" && (
              <button
                type="button"
                onClick={() => void startCamera()}
                disabled={cameraState === "starting"}
                className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-lg bg-foreground text-background text-sm font-semibold hover:bg-foreground/90 disabled:opacity-60"
              >
                <Camera className="h-4 w-4" />
                {cameraState === "starting" ? "Öppnar kamera…" : "Starta kamera"}
              </button>
            )}
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={onPickImage}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full inline-flex items-center justify-center gap-2 h-10 rounded-lg border border-border bg-background text-sm font-medium hover:bg-muted"
              >
                <ImageIcon className="h-4 w-4" />
                Ta/ladda upp foto av QR-koden
              </button>
            </div>
            <form onSubmit={onManualSubmit} className="space-y-2 border-t border-border pt-3">
              <label htmlFor="manual-qr" className="block text-xs font-medium text-muted-foreground">
                Om kameran inte fungerar: klistra in länken eller koden från skylten
              </label>
              <div className="flex gap-2">
                <input
                  id="manual-qr"
                  value={manualValue}
                  onChange={(e) => setManualValue(e.target.value)}
                  placeholder="/checkin/..."
                  className="min-w-0 flex-1 h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
                <button
                  type="submit"
                  className="h-10 shrink-0 rounded-lg bg-foreground px-4 text-sm font-semibold text-background hover:bg-foreground/90"
                >
                  Öppna
                </button>
              </div>
            </form>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

async function loadImageBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if ("createImageBitmap" in window) {
    try {
      return await createImageBitmap(file);
    } catch {
      // Older iOS versions can fail here — fall back to a normal image element.
    }
  }

  return await new Promise<HTMLImageElement>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image-load-failed"));
    };
    img.src = url;
  });
}
