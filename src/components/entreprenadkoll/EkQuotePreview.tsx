import { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Dialog, DialogPortal, DialogOverlay, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { buildEkQuotePdf, EK_TERMS_SOURCE_URL, type EkQuote } from "@/lib/ek-quote-pdf";
import { deliverFile } from "@/lib/app-share";

/** Render every PDF page as an image instead of an iframe, including on iPhone; the file is ready before the download tap. */
export function EkPdfDialog({ build, title, description, filename, pageLabel, open, onOpenChange }: { build: () => Promise<Blob>; title: string; description: string; filename: string; pageLabel: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [result, setResult] = useState<{ blob: Blob; pages: string[] } | null>(null);
  const [error, setError] = useState(false);
  const [zoom, setZoom] = useState(false);
  // Only opening the dialog builds the document; a new function identity while it is open must not start over.
  const latest = useRef(build);
  latest.current = build;
  useEffect(() => {
    if (!open) return;
    let active = true;
    setResult(null); setError(false); setZoom(false);
    void (async () => {
      const blob = await latest.current();
      const pdfjs = await import("pdfjs-dist");
      const worker = await import("pdfjs-dist/build/pdf.worker.min.mjs?url");
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), useSystemFonts: true, isEvalSupported: false }).promise;
      const pages: string[] = [];
      try {
        for (let i = 1; i <= pdf.numPages; i++) {
          if (!active) return;
          const p = await pdf.getPage(i), viewport = p.getViewport({ scale: 1.4 });
          const canvas = document.createElement("canvas"); canvas.width = viewport.width; canvas.height = viewport.height;
          const canvasContext = canvas.getContext("2d");
          if (!canvasContext) throw new Error("PDF-visningen kunde inte öppnas");
          await p.render({ canvasContext, viewport }).promise;
          pages.push(canvas.toDataURL("image/png"));
        }
        if (active) setResult({ blob, pages });
      } finally { await pdf.destroy(); }
    })().catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [open]);
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogPortal><DialogOverlay /><DialogPrimitive.Content className="ha-theme ek-app ek-pdf-screen">
      <div className="ek-pdf-toolbar">
        <div className="min-w-0"><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></div>
        <button type="button" className="ha-secondary shrink-0" onClick={() => onOpenChange(false)} aria-label="Stäng offertvisningen">Stäng ✕</button>
      </div>
      <div className="ek-pdf-pages" aria-label={`${pageLabel}: PDF-sidor`}>
        {!result && !error && <p role="status" className="p-5">Förbereder PDF…</p>}
        {error && <p role="alert" className="p-5">PDF:en kunde inte visas. Stäng och försök igen.</p>}
        <div className={zoom ? "ek-pdf-paper ek-pdf-zoom" : "ek-pdf-paper"}>
          {result?.pages.map((src, i) => <img key={i} src={src} alt={`${pageLabel}, sida ${i + 1} av ${result.pages.length}`} className="w-full mb-4 border border-border" />)}
        </div>
      </div>
      {result && <div className="ek-pdf-actions">
        <button type="button" className="ha-secondary" aria-pressed={zoom} onClick={() => setZoom(v => !v)}>{zoom ? "Anpassa sidan" : "Förstora"}</button>
        <button type="button" className="ha-primary" onClick={() => { void deliverFile(result.blob, filename).catch(() => setError(true)); }}>Ladda ner PDF</button>
      </div>}
    </DialogPrimitive.Content></DialogPortal>
  </Dialog>;
}

export function EkTermsLink({ className = "ek-link" }: { className?: string }) {
  return <a className={className} href={EK_TERMS_SOURCE_URL} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">Hantverkarformuläret 17 hos Konsumentverket ↗</a>;
}

export function EkQuotePreview({ quote, open, onOpenChange }: { quote: EkQuote; open: boolean; onOpenChange: (open: boolean) => void }) {
  return <EkPdfDialog open={open} onOpenChange={onOpenChange}
    build={() => buildEkQuotePdf(quote)}
    title="Förhandsvisa offert"
    description="Det här är PDF:en kunden kan öppna via sin länk."
    filename="offert.pdf" pageLabel="Offert" />;
}

/** A small, metadata-free PNG is persisted with the agreement, not a device-only preview. */
export function EkQuoteLogo({ value, onChange, compact = false }: { value: string; onChange: (value: string) => void; compact?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function read(file: File) {
    setBusy(true); setError("");
    let url = "";
    try {
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) throw new Error("Välj PNG, JPG eller WebP, högst 5 MB.");
      url = URL.createObjectURL(file);
      const image = new Image(); image.src = url; await image.decode();
      const scale = Math.min(1, 600 / image.naturalWidth, 240 / image.naturalHeight);
      const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL("image/png");
      if (data.length > 140000) throw new Error("Logotypen är för detaljrik. Välj en enklare eller mindre bild.");
      onChange(data);
    } catch (e) { setError(e instanceof Error ? e.message : "Bilden kunde inte läsas."); }
    finally { if (url) URL.revokeObjectURL(url); setBusy(false); }
  }
  return <>
    <button type="button" className="ek-link" aria-label={value ? "Ändra logotyp" : "Lägg till logotyp"} onClick={() => setOpen(true)}>{compact ? "Logotyp" : value ? "Ändra logotyp" : "Lägg till logotyp"}</button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="ha-theme ek-app">
        <DialogTitle>Logotyp på offerten</DialogTitle>
        <DialogDescription>Frivilligt. Visas högst upp och återanvänds på nästa jobb när du sparar.</DialogDescription>
        {value && <img src={value} alt="Din logotyp" className="max-h-24 max-w-full object-contain" />}
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Välj logotyp" onChange={e => { const file = e.target.files?.[0]; if (file) void read(file); e.target.value = ""; }} />
        {busy && <p role="status">Förbereder logotyp…</p>}
        {error && <p role="alert">{error}</p>}
        <div className="flex gap-3">{value && <button type="button" className="ha-secondary" onClick={() => onChange("")}>Ta bort</button>}<button type="button" className="ha-primary flex-1" disabled={busy} onClick={() => setOpen(false)}>Klart</button></div>
      </DialogContent>
    </Dialog>
  </>;
}