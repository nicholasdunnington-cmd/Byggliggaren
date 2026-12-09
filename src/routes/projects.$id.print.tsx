import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckinQr, projectHasLogoQr } from "@/components/CheckinQr";
import { fetchProject } from "@/lib/queries";
import { useEffect, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { deliverFile } from "@/lib/app-share";
import { Button } from "@/components/ui/button";
import logo from "@/assets/logo.jpeg";
import pizzaLogo from "@/assets/pizza-logo.webp";
import loggenIcon from "@/assets/personalloggen-icon.png.asset.json";
import { getSiteBrand } from "@/lib/site-brand";
import { CtaPill } from "@/components/CtaPill";
import { ArrowLeft, Printer, Share } from "lucide-react";
import { stockholmToday } from "@/lib/print-activation";
import { useAppMode } from "@/lib/app-mode";
import { appWebManagedText } from "@/lib/app-identity";

export const Route = createFileRoute("/projects/$id/print")({
  component: Print,
  head: () => ({
    meta: [{ title: "QR-skylt för arbetsplatsen – Byggliggaren" }, { name: "description", content: "Skriv ut projektets QR-skylt för in- och utcheckning." }, { property: "og:title", content: "QR-skylt för arbetsplatsen – Byggliggaren" }, { property: "og:description", content: "Projektets skylt för personalliggaren." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" }],
    styles: [
      {
        children: `
.print-sheet {
  width: 186mm;
  max-width: 100%;
  box-sizing: border-box;
  padding: 8mm;
}
@media screen and (max-width: 640px) {
  .print-sheet { padding: 5mm; }
  .print-qr { width: 78vw !important; height: 78vw !important; }
}
@media print {
  @page { size: A4 portrait; margin: 10mm; }
  html, body { background: #fff !important; margin: 0 !important; padding: 0 !important; }
  .print-wrap { padding: 0 !important; display: block !important; }
  .print-sheet {
    width: 100% !important;
    max-width: 190mm !important;
    height: auto !important;
    max-height: 275mm !important;
    margin: 0 auto !important;
    padding: 6mm !important;
    border: 2px solid #000 !important;
    box-shadow: none !important;
    page-break-inside: avoid;
    break-inside: avoid;
    overflow: hidden;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .print-qr { width: 100mm !important; height: 100mm !important; }
}`,
      },
    ],
  }),
});

function Print() {
  const mode = useAppMode();
  const { id } = useParams({ from: "/projects/$id/print" });
  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });

  useEffect(() => {
    if (!project || !mode.ready || mode.native) return;
    const timer = setTimeout(() => window.print(), 400);
    return () => clearTimeout(timer);
  }, [project, mode.ready, mode.native]);

  // Appen: skylten förbereds som PDF så att trycket kan öppna telefonens delningsruta direkt.
  const qrCanvas = useRef<HTMLCanvasElement>(null);
  const [signPdf, setSignPdf] = useState<Blob | null>(null);
  const signReady = !!project && mode.native && getSiteBrand() === "byggliggaren";
  useEffect(() => {
    if (!signReady || !project) return;
    let cancelled = false;
    void (async () => {
      try {
        const canvas = qrCanvas.current;
        if (!canvas) return;
        const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
        if (!png) return;
        const [qrPng, logoJpg, { createQrSignPdf }] = await Promise.all([
          png.arrayBuffer(), fetch(logo).then((r) => r.arrayBuffer()), import("@/lib/qr-sign-pdf"),
        ]);
        const bytes = await createQrSignPdf({
          name: project.name, address: project.address, skvId: project.skv_id,
          url: `${window.location.origin}/checkin/${project.qr_token}`,
          qrPng: new Uint8Array(qrPng), logoJpg: new Uint8Array(logoJpg), logoInQr: projectHasLogoQr(project.created_at),
          footer: "byggliggaren.com · Personalliggaren ska finnas tillgänglig på arbetsplatsen",
        });
        if (!cancelled) setSignPdf(new Blob([Uint8Array.from(bytes)], { type: "application/pdf" }));
      } catch { /* knappen faller tillbaka på vanlig utskrift */ }
    })();
    return () => { cancelled = true; };
  }, [signReady, project]);

  if (!project) return null;
  const storedBrand = (project as { site_brand?: string }).site_brand;
  const isPizza = getSiteBrand() === "pizza" || storedBrand === "pizza";
  const isLoggen = getSiteBrand() === "personalloggen" || storedBrand === "personalloggen";
  const url = `${window.location.origin}/checkin/${project.qr_token}`;

  const isBygg = !isPizza && !isLoggen;
  const needsActivation = isBygg && project.active === false;
  const today = stockholmToday(new Date());
  const startDate = (project as { start_date?: string | null }).start_date ?? null;
  const deferred = !!startDate && startDate > today;
  const tomorrow = (() => { const d = new Date(`${today}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); })();
  const startLabel = !startDate ? null : startDate === tomorrow ? "i morgon" : new Date(`${startDate}T12:00:00Z`).toLocaleDateString("sv-SE", { day: "numeric", month: "long" });
  const doPrint = () => { if (signPdf) void deliverFile(signPdf, "qr-skylt.pdf"); else window.print(); };

  return (
    <div className="print-wrap min-h-screen w-full bg-white text-black flex flex-col items-center justify-start p-4">
      <div className="no-print w-full max-w-[186mm] mb-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          {mode.native ? <span /> : <Button asChild variant="ghost" size="sm" className="-ml-2">
            <Link to="/projects/$id" params={{ id }}>
              <ArrowLeft className="h-4 w-4" />
              {isBygg ? "Tillbaka till projektet" : "Tillbaka till verksamheten"}
            </Link>
          </Button>}
          <Button
            variant="outline"
            size="sm"
            onClick={doPrint}
            onTouchEnd={(e) => {
              e.preventDefault();
              doPrint();
            }}
          >
            {mode.native ? <Share className="h-4 w-4" /> : <Printer className="h-4 w-4" />}
            {mode.native ? "Dela eller skriv ut" : "Skriv ut"}
          </Button>
        </div>
        {needsActivation && mode.ready && (mode.native ? <p className="text-sm text-muted-foreground">{appWebManagedText(getSiteBrand())}</p> : (
          <div className="rounded-md border border-primary/30 bg-primary/5 p-4 text-foreground">
            <p className="font-semibold">Skylten är klar – aktivera projektet så att QR-koden fungerar</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {deferred
                ? `Aktivera nu, så är incheckningen öppen när personalen kommer ${startLabel === "i morgon" ? "i morgon" : `den ${startLabel}`}. Den betalda perioden börjar först på startdatumet.`
                : "Personalen kan inte checka in förrän projektet är aktiverat. Det tar under en minut."}
            </p>
            <CtaPill to="/projects/$id" params={{ id }} search={{ activate: "1" }} size="sm" className="mt-3">
              Aktivera projektet
            </CtaPill>
          </div>
        ))}
      </div>
      {signReady && <QRCodeCanvas ref={qrCanvas} value={url} size={1000} level={projectHasLogoQr(project.created_at) ? "H" : "M"} marginSize={0} className="hidden" aria-hidden />}
      <div className="print-sheet bg-white text-black border-2 border-black flex flex-col items-center text-center gap-[4mm]">
        <div className="flex flex-col items-center w-full">
          <h1 style={{ fontSize: "10mm", lineHeight: 1.1 }} className="font-bold break-words w-full">
            {project.name}
          </h1>
          {project.address && (
            <p style={{ fontSize: "5mm" }} className="mt-[1mm] break-words w-full">
              {project.address}
            </p>
          )}
          {!isPizza && !isLoggen && project.skv_id?.trim() && (
            <p style={{ fontSize: "5mm" }} className="mt-[1mm] font-semibold break-words w-full">
              Byggarbetsplats-ID (Skatteverket): {project.skv_id.trim()}
            </p>
          )}
        </div>

        <div className="flex flex-col items-center w-full">
          {isLoggen ? (
            <div className="flex items-center gap-[3mm] mb-[3mm]">
              <img src={loggenIcon.url} alt="restaurangboken.se" style={{ height: "18mm", width: "18mm" }} />
              <span style={{ fontSize: "6mm", color: "#788873" }} className="font-bold">restaurangboken.se</span>
            </div>
          ) : isPizza ? (
            <div className="flex items-center gap-[3mm] mb-[3mm]">
              <img src={pizzaLogo} alt="Pizzaregistret" style={{ height: "18mm", width: "18mm" }} />
              <span style={{ fontSize: "6mm", color: "#1f4a36" }} className="font-bold">Personalliggaren för Pizzerior</span>
            </div>
          ) : (
            <img src={logo} alt="Byggliggaren" style={{ height: "18mm" }} className="w-auto mb-[3mm]" />
          )}
          <div style={{ fontSize: "3.5mm", letterSpacing: "0.25em" }} className="uppercase mb-[3mm]">
            Elektronisk personalliggare
          </div>
          <div style={{ padding: "3mm", border: "1px solid #000", background: "#fff" }}>
            <CheckinQr
              value={url}
              size={400}
              withLogo={isPizza || isLoggen || projectHasLogoQr(project.created_at)}
              brand={isLoggen ? "personalloggen" : isPizza ? "pizza" : "byggliggaren"}
              className="print-qr"
              style={{ width: "100mm", height: "100mm" }}
            />
          </div>
          <p style={{ fontSize: "7mm" }} className="font-bold mt-[3mm]">
            Skanna för in-/utcheckning
          </p>
          <p style={{ fontSize: "4mm" }} className="mt-[2mm] break-all max-w-full">
            {url}
          </p>
        </div>

        <div className="w-full mt-auto">
          <div style={{ fontSize: "3.2mm" }} className="border-t border-black pt-[2mm]">
            {isLoggen ? "restaurangboken.se · Personalliggaren ska finnas tillgänglig i verksamheten" : isPizza ? "pizzaregistret.se · Personalliggaren ska finnas tillgänglig i verksamheten" : "byggliggaren.com · Personalliggaren ska finnas tillgänglig på arbetsplatsen"}
          </div>
        </div>
      </div>
    </div>

  );
}

