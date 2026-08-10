import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { fetchProject } from "@/lib/queries";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/logo.jpeg";

export const Route = createFileRoute("/projects/$id/print")({
  component: Print,
  head: () => ({
    styles: [
      {
        children: `
@media print {
  @page { size: A4 portrait; margin: 12mm; }
  html, body { background: #fff !important; }
  .print-sheet {
    width: 186mm !important;
    height: 273mm !important;
    margin: 0 !important;
    padding: 10mm !important;
    box-shadow: none !important;
    page-break-inside: avoid;
    break-inside: avoid;
    overflow: hidden;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
}`,
      },
    ],
  }),
});

function Print() {
  const { id } = useParams({ from: "/projects/$id/print" });
  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });

  useEffect(() => {
    if (project) setTimeout(() => window.print(), 400);
  }, [project]);

  if (!project) return null;
  const url = `${window.location.origin}/checkin/${project.qr_token}`;

  return (
    <div className="min-h-screen w-full bg-white text-black flex items-start justify-center p-4 print:p-0">
      <div className="no-print fixed top-4 right-4 z-10">
        <Button variant="outline" onClick={() => window.print()}>Skriv ut</Button>
      </div>
      <div
        className="print-sheet bg-white text-black border-2 border-black rounded-sm flex flex-col items-center justify-between text-center"
        style={{
          width: "186mm",
          height: "273mm",
          padding: "10mm",
          boxSizing: "border-box",
          maxWidth: "100%",
        }}
      >
        <div className="flex flex-col items-center w-full">
          <img src={logo} alt="Byggliggaren" style={{ height: "16mm" }} className="w-auto mb-2" />
          <div style={{ fontSize: "4mm", letterSpacing: "0.25em" }} className="uppercase mb-3">
            Elektronisk personalliggare
          </div>
          <h1 style={{ fontSize: "12mm", lineHeight: 1.1 }} className="font-bold break-words w-full">
            {project.name}
          </h1>
          {project.address && (
            <p style={{ fontSize: "6mm" }} className="mt-1 break-words w-full">
              {project.address}
            </p>
          )}
        </div>

        <div className="flex flex-col items-center">
          <div style={{ padding: "4mm", border: "1px solid #000", background: "#fff" }}>
            <QRCodeSVG value={url} size={480} level="M" style={{ width: "110mm", height: "110mm" }} />
          </div>
          <p style={{ fontSize: "8mm" }} className="font-bold mt-4">
            Skanna för in-/utcheckning
          </p>
          <p style={{ fontSize: "4.5mm" }} className="mt-2 break-all max-w-full">
            {url}
          </p>
        </div>

        <div className="w-full">
          {project.skv_id && (
            <p style={{ fontSize: "4mm" }} className="mb-2">
              Skatteverket ID: {project.skv_id}
            </p>
          )}
          <div style={{ fontSize: "3.5mm" }} className="border-t border-black pt-2">
            byggliggaren.com · Personalliggaren ska finnas tillgänglig på arbetsplatsen
          </div>
        </div>
      </div>
    </div>
  );
}

