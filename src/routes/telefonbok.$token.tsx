import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getProjectPhonebook } from "@/lib/checkin.functions";
import logo from "@/assets/logo.webp";
import { useEffect, useState } from "react";
import { DICTS, detectLang, type Lang } from "@/lib/checkin-i18n";
import { workerPagesDict } from "@/lib/worker-pages-i18n";

export const Route = createFileRoute("/telefonbok/$token")({
  head: () => ({
    meta: [
      { title: "Telefonbok för projektet | Byggliggaren" },
      { name: "description", content: "Telefonnummer till övriga på samma byggprojekt." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Telefonbok för projektet | Byggliggaren" },
      { property: "og:description", content: "Telefonnummer till övriga på samma byggprojekt." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Phonebook,
});

function Phonebook() {
  const { token } = useParams({ from: "/telefonbok/$token" });
  const [lang, setLang] = useState<Lang>("sv");
  useEffect(() => { setLang(detectLang()); }, []);
  const p = workerPagesDict(lang);
  const load = useServerFn(getProjectPhonebook);
  const { data, isLoading } = useQuery({
    queryKey: ["phonebook", token],
    queryFn: () => load({ data: { token } }),
    refetchInterval: 30000,
    staleTime: 0,
  });

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="flex-1 mx-auto w-full max-w-md px-4 py-6">
        <img src={logo} alt="Byggliggaren" className="h-9 w-auto mb-5" />
        <h1 className="text-2xl font-semibold tracking-tight">{p.phonebook}</h1>
        {data?.projectName && (
          <p className="mt-1 text-sm text-muted-foreground">{data.projectName}</p>
        )}

        {isLoading && <p className="mt-6 text-sm text-muted-foreground">{DICTS[lang].loading}</p>}

        {!isLoading && data && !data.enabled && (
          <p className="mt-6 rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
            {data.reason === "not_checked_in"
              ? p.phonebookCheckIn
              : p.phonebookOff}
          </p>
        )}

        {!isLoading && data?.enabled && (
          <>
            <ul className="mt-5 divide-y divide-border rounded-md border border-border bg-card">
              {data.entries.length === 0 && (
                <li className="p-4 text-sm text-muted-foreground">{p.phonebookEmpty}</li>
              )}
              {data.entries.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{e.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[e.role, e.company].filter(Boolean).join(" · ") || "—"}
                    </p>
                  </div>
                  {e.phone ? (
                    <a
                      href={`tel:${e.phone.replace(/\s/g, "")}`}
                      className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                    >
                      <Phone className="h-4 w-4" /> {e.phone}
                    </a>
                  ) : (
                    <span className="shrink-0 text-xs text-muted-foreground">{p.noNumber}</span>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">
              {p.phonebookShared}
            </p>
          </>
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
