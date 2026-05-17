import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { fetchProject } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";

export const Route = createFileRoute("/projects/$id/")({
  component: Dashboard,
});

function Dashboard() {
  const { id } = useParams({ from: "/projects/$id/" });
  const { data: project, isLoading } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });

  if (isLoading || !project) return <p className="text-sm text-muted-foreground">Laddar…</p>;

  const checkinUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/checkin/${project.qr_token}`;

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="border border-border rounded-md bg-card p-6">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">Projektinformation</h2>
        <Row label="Projektnamn" value={project.name} />
        <Row label="Adress" value={project.address} />
        <Row label="Byggherre" value={project.byggherre} />
        <Row label="Huvudentreprenör" value={project.huvudentreprenor} />
        <Row label="Org.nummer" value={project.org_nr} />
        <Row label="SKV ID" value={project.skv_id} />
        <Row label="Startdatum" value={project.start_date} />
        <Row label="Slutdatum" value={project.end_date} />
      </div>

      <div className="border border-border rounded-md bg-card p-6 flex flex-col items-center">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4 self-start">QR-kod</h2>
        <div className="bg-white p-4 border border-border rounded-sm">
          <QRCodeSVG value={checkinUrl} size={220} level="M" />
        </div>
        <p className="text-xs text-muted-foreground mt-3 break-all text-center">{checkinUrl}</p>
        <Link to="/projects/$id/print" params={{ id }} className="mt-4 w-full">
          <Button variant="outline" className="w-full"><Printer className="h-4 w-4 mr-2" />Skriv ut QR-skylt</Button>
        </Link>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex justify-between py-2 border-b border-border last:border-0 gap-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-right">{value || "—"}</span>
    </div>
  );
}
