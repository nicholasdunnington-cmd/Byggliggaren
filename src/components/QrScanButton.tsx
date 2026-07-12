import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Camera, X } from "lucide-react";
import { toast } from "sonner";

// Minimal type for the (still non-standard) BarcodeDetector API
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
  noDetectorError,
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
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError(null);

    async function start() {
      try {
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
        await video.play().catch(() => {});

        const Ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtor })
          .BarcodeDetector;
        if (!Ctor) {
          setError(
            noDetectorError ??
              "Din webbläsare stöder inte automatisk QR-avläsning. Peka kameran på koden och skriv in adressen manuellt, eller använd Safari/Chrome senaste version.",
          );
          return;
        }
        const detector = new Ctor({ formats: ["qr_code"] });

        const tick = async () => {
          if (cancelled || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            const value = codes[0]?.rawValue;
            if (value) {
              handleValue(value);
              return;
            }
          } catch {
            /* ignore per-frame errors */
          }
          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      } catch {
        setError(
          cameraError ??
            "Kunde inte öppna kameran. Tillåt kameraåtkomst i webbläsarens inställningar och försök igen.",
        );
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
  }, [open, cameraError, noDetectorError]);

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
          <div className="px-4 py-3 text-xs text-muted-foreground">
            {error ?? aimHint ?? "Rikta kameran mot QR-koden på incheckningsskylten."}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
