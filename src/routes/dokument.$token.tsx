import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, FileCheck2, FileWarning, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getWorkerDocuments, getWorkerDocumentUrl } from "@/lib/documents-access.functions";
import { formatDate } from "@/lib/documents.shared";
import { toast } from "sonner";
import logo from "@/assets/logo.webp";
import { useEffect, useState } from "react";
import { DICTS, detectLang, type Lang } from "@/lib/checkin-i18n";
import { workerDict } from "@/lib/worker-i18n";
import { workerPagesDict } from "@/lib/worker-pages-i18n";

type Search = { e?: string };

export const Route = createFileRoute("/dokument/$token")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    e: typeof s.e === "string" ? s.e : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Arbetsmiljö & Dokument | Byggliggaren" },
      { name: "description", content: "Dokument för byggprojektet, delade med personal på plats." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Arbetsmiljö & Dokument | Byggliggaren" },
      { property: "og:description", content: "Dokument för byggprojektet, delade med personal på plats." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WorkerDocuments,
});

function WorkerDocuments() {
  const { token } = useParams({ from: "/dokument/$token" });
  const { e: employeeId } = Route.useSearch();
  const [lang, setLang] = useState<Lang>("sv");
  useEffect(() => { setLang(detectLang()); }, []);
  const p = workerPagesDict(lang);
  const load = useServerFn(getWorkerDocuments);
  const getUrl = useServerFn(getWorkerDocumentUrl);

  const { data, isLoading } = useQuery({
    queryKey: ["worker-documents", token, employeeId],
    queryFn: () => {
      if (!employeeId) throw new Error("Checka in först");
      return load({ data: { token, employeeId } });
    },
    enabled: Boolean(employeeId),
    refetchInterval: 30000,
    staleTime: 0,
  });

  async function open(documentId: string) {
    if (!employeeId) return;
    try {
      const { url } = await getUrl({ data: { token, employeeId, documentId } });
      window.location.assign(url);
    } catch (err: any) {
      // The server's own reason is Swedish; other languages get the translated message.
      toast.error(lang === "sv" && err?.message ? err.message : p.docOpenFailed);
    }
  }


  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="flex-1 mx-auto w-full max-w-md px-4 py-6">
        <img src={logo} alt="Byggliggaren" className="h-9 w-auto mb-5" />
        <h1 className="text-2xl font-semibold tracking-tight">{workerDict(lang).docs}</h1>
        {data?.projectName && <p className="mt-1 text-sm text-muted-foreground">{data.projectName}</p>}

        {isLoading && <p className="mt-6 text-sm text-muted-foreground">{DICTS[lang].loading}</p>}

        {!isLoading && (!employeeId || (data && !data.allowed)) && (
          <p className="mt-6 rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
            {p.docsCheckIn}
          </p>
        )}

        {!isLoading && data?.allowed && (
          <ul className="mt-5 divide-y divide-border rounded-md border border-border bg-card">
            {data.rows.length === 0 && (
              <li className="p-4 text-sm text-muted-foreground">{p.docsEmpty}</li>
            )}
            {data.rows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{r.label}</p>
                  {r.hasFile ? (
                    <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                      <FileCheck2 className="h-3.5 w-3.5" /> {p.uploaded}
                      {r.uploadedAt ? ` · ${formatDate(r.uploadedAt)}` : ""}
                    </span>
                  ) : (
                    <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">
                      <FileWarning className="h-3.5 w-3.5" /> {p.missing}
                    </span>
                  )}
                </div>
                {r.hasFile && (
                  <Button variant="outline" size="sm" className="shrink-0 gap-1.5" onClick={() => open(r.id)}>
                    <ExternalLink className="h-4 w-4" /> {p.view}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}

        <Button
          variant="outline"
          className="mt-6 w-full gap-2"
          onClick={() => {
            window.location.href = `/checkin/${token}`;
          }}
        >
          <ArrowLeft className="h-4 w-4" /> {p.back}
        </Button>
      </main>
    </div>
  );
}
