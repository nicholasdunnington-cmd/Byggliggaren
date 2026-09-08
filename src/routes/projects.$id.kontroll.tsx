import { createFileRoute, useParams, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FileCheck2, FileWarning, ExternalLink, ShieldCheck, ArrowLeft, Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DocumentShareDialog } from "@/components/DocumentShareDialog";
import { getDocumentsOverview, getDocumentFileUrl } from "@/lib/documents.functions";
import { DOC_LABELS, DOCUMENT_TYPES, ADDON_PRICE_LABEL, formatBytes, formatDate } from "@/lib/documents.shared";

export const Route = createFileRoute("/projects/$id/kontroll")({
  head: () => ({
    meta: [
      { title: "Visa vid kontroll – Byggliggaren" },
      {
        name: "description",
        content: "Läsbart kontrolläge med projektets obligatoriska dokument för inspektion på plats.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Visa vid kontroll – Byggliggaren" },
      { property: "og:description", content: "Projektets obligatoriska dokument i ett läsbart kontrolläge." },
    ],
  }),
  component: InspectionMode,
});

function InspectionMode() {
  const { id } = useParams({ from: "/projects/$id/kontroll" });
  const load = useServerFn(getDocumentsOverview);
  const fileUrl = useServerFn(getDocumentFileUrl);
  const { data, isLoading } = useQuery({
    queryKey: ["project-documents", id],
    queryFn: () => load({ data: { projectId: id } }),
  });

  async function open(documentId: string) {
    try {
      const { url } = await fileUrl({ data: { projectId: id, documentId } });
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err: any) {
      toast.error(err?.message ?? "Kunde inte öppna dokumentet");
    }
  }

  if (isLoading) return <p className="text-sm text-muted-foreground">Laddar…</p>;

  const addonActive = data?.addon.active === true;

  /* -------- Teaser: dokumenten visas alltid, även utan tillägg -------- */
  if (!addonActive) {
    return (
      <div className="max-w-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold tracking-tight">Visa vid kontroll</h1>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground">
            <Lock className="h-3.5 w-3.5" /> Tillägg
          </span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{data?.project.name}</p>

        <div className="mt-4 rounded-md border border-border bg-surface p-4">
          <p className="text-sm font-medium">
            Med dokumenttillägget visar du dessa handlingar direkt vid en oanmäld kontroll – och delar dem
            med myndigheten med en läsbar länk eller QR-kod.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">{ADDON_PRICE_LABEL} per projekt</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button asChild className="h-11">
              <Link to="/projects/$id/dokument" params={{ id }}>
                Aktivera dokumenttillägget
              </Link>
            </Button>
            <Button variant="outline" className="h-11 gap-1.5" disabled>
              <ShieldCheck className="h-4 w-4" /> Dela med myndighet
            </Button>
          </div>
        </div>

        <section className="mt-6">
          <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
            Obligatoriska dokument
          </h2>
          <ul className="mt-2 divide-y divide-border rounded-md border border-border bg-card">
            {DOCUMENT_TYPES.map((t) => (
              <li key={t} className="flex items-center justify-between gap-3 border-l-4 border-l-destructive/60 p-3">
                <p className="text-base font-semibold">{DOC_LABELS[t]}</p>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive">
                  <FileWarning className="h-3.5 w-3.5" /> Saknas
                </span>
              </li>
            ))}
          </ul>
        </section>

        <Button asChild variant="outline" className="mt-6 h-11 gap-1.5">
          <Link to="/projects/$id/dokument" params={{ id }}>
            <ArrowLeft className="h-4 w-4" /> Till dokumentadministrationen
          </Link>
        </Button>
      </div>
    );
  }

  const rows = data?.rows ?? [];
  const groups = [
    {
      title: "Arbetsmiljö",
      rows: rows.filter((r) => r.documentType === "arbetsmiljoplan" || r.documentType === "riskbedomning"),
    },
    { title: "Underentreprenörer", rows: rows.filter((r) => r.documentType === "f_skattebevis") },
    { title: "Övrigt", rows: rows.filter((r) => r.documentType === "bygglov") },
  ];

  return (
    <div className="max-w-lg">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight">Visa vid kontroll</h1>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
          <ShieldCheck className="h-3.5 w-3.5" /> Endast läsläge
        </span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{data?.project.name}</p>

      <div className="mt-4">
        <DocumentShareDialog projectId={id} />
      </div>

      {groups.map((g) =>
        g.rows.length ? (
          <section key={g.title} className="mt-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">{g.title}</h2>
            <ul className="mt-2 divide-y divide-border rounded-md border border-border bg-card">
              {g.rows.map((r) => (
                <li
                  key={r.key}
                  className={`flex items-center justify-between gap-3 border-l-4 p-3 ${
                    r.filename ? "border-l-success" : "border-l-destructive/60"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-base font-semibold">
                      {r.subcontractorName
                        ? `${r.subcontractorName} – ${DOC_LABELS[r.documentType]}`
                        : DOC_LABELS[r.documentType]}
                    </p>
                    {r.filename ? (
                      <>
                        <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                          <FileCheck2 className="h-3.5 w-3.5" /> Tillgänglig på plats
                        </span>
                        <p className="mt-1 truncate text-xs text-muted-foreground">
                          {[r.filename, formatBytes(r.fileSize), formatDate(r.uploadedAt)]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </>
                    ) : (
                      <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                        <FileWarning className="h-3.5 w-3.5" /> Saknas
                      </span>
                    )}
                  </div>
                  {r.filename && (
                    <Button className="h-11 shrink-0 gap-1.5" onClick={() => r.documentId && open(r.documentId)}>
                      <ExternalLink className="h-4 w-4" /> Visa
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}

      <Button asChild variant="outline" className="mt-6 h-11 gap-1.5">
        <Link to="/projects/$id/dokument" params={{ id }}>
          <ArrowLeft className="h-4 w-4" /> Till dokumentadministrationen
        </Link>
      </Button>
    </div>
  );
}
