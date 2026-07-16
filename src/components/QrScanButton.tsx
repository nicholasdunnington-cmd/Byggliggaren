import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Camera, X, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import jsQR from "jsqr";

// Optional native detector (Chrome/Android). iOS Safari lacks this — we use jsQR as fallback.
type DetectedBarcode = { rawValue: string };
type BarcodeDetectorCtor = new (opts: { formats: string[] }) => {
  detect: (source: CanvasImageSource) => Promise<DetectedBarcode[]>;
};

export function QrScanButton({
  className,
  label,
  dialogTitle,
  aimHint,
  cameraError,
}: {
  className?: string;
  label?: string;
  dialogTitle?: string;
  aimHint?: string;
  cameraError?: string;
  noDetectorError?: string;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError(null);

    const canvas = document.createElement("canvas");
    canvasRef.current = canvas;

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("no-getusermedia");
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.setAttribute("playsinline", "true");
        video.muted = true;
        await video.play().catch(() => {});

        const Ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
          .BarcodeDetector;
        const detector = Ctor ? new Ctor({ formats: ["qr_code"] }) : null;

        const tick = async () => {
          if (cancelled) return;
          const v = videoRef.current;
          if (!v || v.readyState < 2 || v.videoWidth === 0) {
            rafRef.current = requestAnimationFrame(tick);
            return;
          }
          try {
            if (detector) {
              const codes = await detector.detect(v);
              const value = codes[0]?.rawValue;
              if (value) return handleValue(value);
            } else {
              const c = canvasRef.current!;
              const w = (c.width = v.videoWidth);
              const h = (c.height = v.videoHeight);
              const ctx = c.getContext("2d", { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(v, 0, 0, w, h);
                const img = ctx.getImageData(0, 0, w, h);
                const result = jsQR(img.data, w, h, { inversionAttempts: "attemptBoth" });
                if (result?.data) return handleValue(result.data);
              }
            }
          } catch {
            /* per-frame errors are fine */
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } catch (err: any) {
        const name = err?.name || "";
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
              "Kunde inte öppna kameran. Kontrollera att sidan körs över HTTPS och att kameraåtkomst är tillåten. Du kan också ladda upp ett foto av QR-koden nedan.",
          );
        }
      }
    }

    function handleValue(value: string) {
      try {
        const url = new URL(value, window.location.origin);
        const sameOrigin =
          url.origin === window.location.origin ||
          url.hostname.endsWith("byggliggaren.com") ||
          url.hostname.endsWith("byggliggaren.lovable.app");
        if (sameOrigin && url.pathname.startsWith("/checkin/")) {
          cleanup();
          setOpen(false);
          window.location.href = url.pathname + url.search;
          return;
        }
        toast.error("QR-koden verkar inte vara en Byggliggaren-incheckning.");
      } catch {
        toast.error("Kunde inte läsa QR-koden.");
      }
    }

    function cleanup() {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    void start();
    return cleanup;
  }, [open, cameraError]);

  async function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file);
      const c = document.createElement("canvas");
      c.width = bitmap.width;
      c.height = bitmap.height;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(bitmap, 0, 0);
      const img = ctx.getImageData(0, 0, c.width, c.height);
      const result = jsQR(img.data, c.width, c.height, { inversionAttempts: "attemptBoth" });
      if (result?.data) {
        try {
          const url = new URL(result.data, window.location.origin);
          const sameOrigin =
            url.origin === window.location.origin ||
            url.hostname.endsWith("byggliggaren.com") ||
            url.hostname.endsWith("byggliggaren.lovable.app");
          if (sameOrigin && url.pathname.startsWith("/checkin/")) {
            setOpen(false);
            window.location.href = url.pathname + url.search;
            return;
          }
          toast.error("QR-koden verkar inte vara en Byggliggaren-incheckning.");
        } catch {
          toast.error("Kunde inte tolka QR-koden.");
        }
      } else {
        toast.error("Ingen QR-kod hittades i bilden. Prova ett tydligare foto.");
      }
    } catch {
      toast.error("Kunde inte läsa bilden.");
    }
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
          <div className="relative bg-black aspect-square">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="absolute inset-0 h-full w-full object-cover"
            />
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
              {error ?? aimHint ?? "Rikta kameran mot QR-koden på incheckningsskylten."}
            </div>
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
                Ladda upp foto av QR-koden istället
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
