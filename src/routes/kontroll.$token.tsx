import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { FileCheck2, ExternalLink, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getSharedDocuments, getSharedDocumentUrl } from "@/lib/documents-access.functions";
import { formatBytes, formatDate } from "@/lib/documents.shared";
import { toast } from "sonner";
import logo from "@/assets/logo.webp";

export const Route = createFileRoute("/kontroll/$token")({
  head: () => ({
    meta: [
      { title: "Dokument vid kontroll | Byggliggaren" },
      { name: "description", content: "Läsbar sammanställning av byggprojektets obligatoriska dokument." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Dokument vid kontroll | Byggliggaren" },
      { property: "og:description", content: "Läsbar sammanställning av byggprojektets obligatoriska dokument." },
    ],
  }),
  component: InspectorShare,
});

function InspectorShare() {
  const { token } = useParams({ from: "/kontroll/$token" });
  const load = useServerFn(getSharedDocuments);
  const getUrl = useServerFn(getSharedDocumentUrl);
  const { data, isLoading, error } = useQuery({
    queryKey: ["document-share", token],
    queryFn: () => load({ data: { token } }),
    retry: false,
  });

  async function open(itemId: string) {
    try {
      const { url } = await getUrl({ data: { token, itemId } });
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err: any) {
      toast.error(err?.message ?? "Kunde inte öppna dokumentet");
    }
  }

  const groups: Array<{ title: string; test: (t: string) => boolean }> = [
    { title: "Arbetsmiljö", test: (t) => t === "arbetsmiljoplan" || t === "riskbedomning" },
    { title: "Underentreprenörer", test: (t) => t === "f_skattebevis" },
    { title: "Övrigt", test: (t) => t === "bygglov" },
  ];

  return (
    <main className="min-h-screen bg-background px-4 py-6">
      <div className="mx-auto w-full max-w-lg">
        <img src={logo} alt="Byggliggaren" className="h-9 w-auto mb-5" />
        <h1 className="text-2xl font-bold tracking-tight">Dokument vid kontroll</h1>
        {data && (
          <p className="mt-1 text-sm text-muted-foreground">
            {data.projectName}
            {data.projectAddress ? ` · ${data.projectAddress}` : ""}
          </p>
        )}

        {isLoading && <p className="mt-6 text-sm text-muted-foreground">Laddar…</p>}
        {error && (
          <p className="mt-6 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            {(error as Error).message}
          </p>
        )}

        {data && (
          <>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 font-medium text-success">
                <ShieldCheck className="h-3.5 w-3.5" /> Läsbehörighet · {data.authority}
              </span>
              <span className="rounded-full border border-border px-2.5 py-1 text-muted-foreground">
                Delad {formatDate(data.sharedAt)} · giltig till {formatDate(data.expiresAt)}
              </span>
            </div>

            {groups.map((g) => {
              const items = data.items.filter((i) => g.test(i.documentType));
              if (!items.length) return null;
              return (
                <section key={g.title} className="mt-6">
                  <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">{g.title}</h2>
                  <ul className="mt-2 divide-y divide-border rounded-md border border-border bg-card">
                    {items.map((i) => (
                      <li key={i.id} className="flex items-center justify-between gap-3 p-3">
                        <div className="min-w-0">
                          <p className="truncate text-base font-semibold">{i.label}</p>
                          <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                            <FileCheck2 className="h-3.5 w-3.5" /> Tillgänglig på plats
                          </span>
                          <p className="mt-1 truncate text-xs text-muted-foreground">
                            {[i.filename, formatBytes(i.fileSize)].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                        <Button className="h-11 shrink-0 gap-1.5" onClick={() => open(i.id)}>
                          <ExternalLink className="h-4 w-4" /> Visa
                        </Button>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}

            <p className="mt-6 text-xs text-muted-foreground">
              Länken är läsbar, tidsbegränsad och visar dokumenten som de såg ut när delningen skapades.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
