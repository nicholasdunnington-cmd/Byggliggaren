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
        children: `@page { size: A4 portrait; margin: 0; } @media print { html, body { width: 210mm; height: 297mm; } }`,
      },
    ],
  }),
});

function Print() {
  const { id } = useParams({ from: "/projects/$id/print" });
  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });

  useEffect(() => {
    if (project) setTimeout(() => window.print(), 300);
  }, [project]);

  if (!project) return null;
  const url = `${window.location.origin}/checkin/${project.qr_token}`;

  return (
    <div className="min-h-screen bg-white text-black flex items-center justify-center p-8 print:p-0">
      <div className="no-print fixed top-4 right-4">
        <Button variant="outline" onClick={() => window.print()}>Skriv ut</Button>
      </div>
      <div
        className="text-center border-2 border-black flex flex-col items-center justify-center bg-white print:border-2"
        style={{
          width: "210mm",
          height: "297mm",
          padding: "20mm",
          boxSizing: "border-box",
        }}
      >
        <img src={logo} alt="Byggliggaren" className="h-20 w-auto mb-6" />
        <div className="text-sm uppercase tracking-widest mb-3">Personalliggare</div>
        <h1 className="text-5xl font-bold mb-2">{project.name}</h1>
        {project.address && <p className="text-2xl mb-8">{project.address}</p>}
        <div className="flex justify-center my-8">
          <QRCodeSVG value={url} size={500} level="M" />
        </div>
        <a href={url} className="text-xl text-blue-700 underline break-all max-w-full mb-4">
          {url}
        </a>
        <p className="text-3xl font-semibold mt-2">Skanna för in-/utcheckning</p>
        {project.skv_id && <p className="text-base mt-6">SKV ID: {project.skv_id}</p>}
      </div>
    </div>
  );
}
