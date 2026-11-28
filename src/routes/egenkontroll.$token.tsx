import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RestaurantBrand } from "@/components/personalloggen/RestaurantBrand";
import { SelfcheckForm } from "@/components/personalloggen/SelfcheckForm";
import { getWorkerSelfcheck, signSelfcheckAsWorker } from "@/lib/selfcheck.functions";
import { remainingPoints, type SelfcheckEntry } from "@/lib/selfcheck";

// Bekräftelser visas upptill så att de inte täcker signeringsknappen längst ner.
const TOP = { position: "top-center" } as const;

export const Route = createFileRoute("/egenkontroll/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Egenkontroll – Restaurangboken" },
      { name: "description", content: "Dagens egenkontroll för incheckad personal: temperaturer och rutiner signeras med ett klick." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Egenkontroll – Restaurangboken" },
      { property: "og:description", content: "Dagens egenkontroll för incheckad personal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WorkerSelfcheck,
});

function WorkerSelfcheck() {
  const { token } = useParams({ from: "/egenkontroll/$token" });
  const qc = useQueryClient();
  const load = useServerFn(getWorkerSelfcheck);
  const signFn = useServerFn(signSelfcheckAsWorker);
  const { data, isLoading, error } = useQuery({ queryKey: ["worker-selfcheck", token], queryFn: () => load({ data: { token } }), staleTime: 0 });

  async function sign(entries: SelfcheckEntry[]) {
    const res = await signFn({ data: { token, entries } });
    if (!res.ok) throw new Error(res.error);
    await qc.invalidateQueries({ queryKey: ["worker-selfcheck", token] });
    toast.success("Signerat", TOP);
  }
  const left = data?.enabled ? remainingPoints(data.points, data.logs, data.date).length : 0;

  return (
    <div className="theme-loggen min-h-screen bg-background text-foreground">
      <main className="mx-auto w-full max-w-md px-4 py-6">
        <RestaurantBrand />
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">Egenkontroll</h1>
        {data?.projectName && <p className="mt-1 text-sm text-muted-foreground">{data.projectName}</p>}
        {isLoading && <p className="mt-6 text-sm text-muted-foreground">Laddar…</p>}
        {error && <p role="alert" className="mt-6 text-sm text-destructive">Egenkontrollen kunde inte öppnas. Försök igen.</p>}
        {data && !data.enabled && (
          <p className="mt-6 rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
            {data.reason === "not_checked_in" ? "Egenkontrollen öppnas när du har checkat in på den här enheten. Checka in och försök igen." : "Egenkontrollen är inte påslagen för den här verksamheten."}
          </p>
        )}
        {data?.enabled && (
          <div className="mt-4">
            <p className="mb-4 rounded-md bg-muted/60 px-3 py-2 text-sm">
              {data.responsible && <span className="font-medium">Du ansvarar för egenkontrollen på ditt pass idag. </span>}
              {data.points.length === 0 ? "Inga kontrollpunkter är upplagda ännu." : left === 0 ? "Allt är signerat för idag." : `${left} ${left === 1 ? "kontroll" : "kontroller"} kvar.`}
            </p>
            <SelfcheckForm points={data.points} logs={data.logs} date={data.date} signerName={data.signerName} canSign onSign={sign} />
          </div>
        )}
        <Button variant="ghost" className="mt-2 gap-2" onClick={() => { window.location.href = `/checkin/${token}`; }}><ArrowLeft className="h-4 w-4" />Tillbaka till incheckning</Button>
      </main>
    </div>
  );
}
