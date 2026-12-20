import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { buildEkQuotePdf, EK_TERMS_URL, type EkQuote } from "@/lib/ek-quote-pdf";
import { deliverFile } from "@/lib/app-share";

/** Render every PDF page as an image instead of an iframe, including on iPhone; the file is ready before the download tap. */
export function EkPdfDialog({ build, title, description, filename, pageLabel, open, onOpenChange }: { build: () => Promise<Blob>; title: string; description: string; filename: string; pageLabel: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [result, setResult] = useState<{ blob: Blob; pages: string[] } | null>(null);
  const [error, setError] = useState(false);
  // Only opening the dialog builds the document; a new function identity while it is open must not start over.
  const latest = useRef(build);
  latest.current = build;
  useEffect(() => {
    if (!open) return;
    let active = true;
    setResult(null); setError(false);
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
    <DialogContent className="ha-theme ek-app max-w-3xl max-h-[94dvh] flex flex-col overflow-hidden">
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{description}</DialogDescription>
      <div className="overflow-y-auto min-h-0" aria-label={`${pageLabel}: PDF-sidor`}>
        {!result && !error && <p role="status">Förbereder PDF…</p>}
        {error && <p role="alert">PDF:en kunde inte visas. Stäng och försök igen.</p>}
        {result?.pages.map((src, i) => <img key={i} src={src} alt={`${pageLabel}, sida ${i + 1} av ${result.pages.length}`} className="w-full mb-3 border border-border" />)}
      </div>
      {result && <button type="button" className="ha-primary" onClick={() => { void deliverFile(result.blob, filename).catch(() => setError(true)); }}>Ladda ner PDF</button>}
    </DialogContent>
  </Dialog>;
}

export function EkQuotePreview({ quote, open, onOpenChange, terms = false }: { quote: EkQuote; open: boolean; onOpenChange: (open: boolean) => void; terms?: boolean }) {
  return <EkPdfDialog open={open} onOpenChange={onOpenChange}
    build={() => terms ? fetch(EK_TERMS_URL).then(response => { if (!response.ok) throw new Error("Villkoren kunde inte hämtas"); return response.blob(); }) : buildEkQuotePdf(quote)}
    title={terms ? "Hantverkarformuläret 17" : "Förhandsvisa offert"}
    description={terms ? "Oförändrat original med avtalsmall och allmänna bestämmelser. Avtalsmallen är inte ifylld." : "Det här är PDF:en kunden kan öppna via sin länk."}
    filename={terms ? "hantverkarformularet-17.pdf" : "offert.pdf"} pageLabel={terms ? "Branschvillkor" : "Offert"} />;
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