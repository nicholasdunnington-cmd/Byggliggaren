import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { fetchProject } from "@/lib/queries";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/logo.jpeg";

export const Route = createFileRoute("/projects/$id/print")({
  component: Print,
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
      <div className="text-center max-w-xl w-full border-2 border-black p-10">
        <img src={logo} alt="Byggliggaren" className="h-12 w-auto mx-auto mb-3" />
        <div className="text-xs uppercase tracking-widest mb-2">Personalliggare</div>
        <h1 className="text-4xl font-bold mb-1">{project.name}</h1>
        {project.address && <p className="text-lg mb-8">{project.address}</p>}
        <div className="flex justify-center my-6">
          <QRCodeSVG value={url} size={360} level="M" />
        </div>
        <p className="text-xl font-semibold mt-6">Skanna för in-/utcheckning</p>
        {project.skv_id && <p className="text-sm mt-4">SKV ID: {project.skv_id}</p>}
      </div>
    </div>
  );
}
