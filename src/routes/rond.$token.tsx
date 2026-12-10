import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useMemo } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SafetyRoundView, type SafetyRoundApi } from "@/components/safety-round/SafetyRoundView";
import {
  deleteWorkerSafetyDraft, loadWorkerSafetyRoundReport, loadWorkerSafetyRounds, resolveWorkerSafetyDeviation,
  saveWorkerSafetyDeviation, saveWorkerSafetyRound, signWorkerSafetyRound, startWorkerSafetyRound,
} from "@/lib/safety-round-worker.functions";
import logo from "@/assets/logo.webp";
import { deviceStore, isNetworkError } from "@/lib/offline-store";

export const Route = createFileRoute("/rond/$token")({
  head: () => ({ meta: [
    { title: "Skyddsrond på arbetsplatsen | Byggliggaren" },
    { name: "description", content: "Gå skyddsronden i mobilen som incheckad BAS-U eller skyddsombud." },
    { property: "og:title", content: "Skyddsrond på arbetsplatsen | Byggliggaren" },
    { property: "og:description", content: "Checklista, avvikelser och protokoll för skyddsronden." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: WorkerSafetyRound,
});

function WorkerSafetyRound() {
  const { token } = Route.useParams();
  const load = useServerFn(loadWorkerSafetyRounds);
  const start = useServerFn(startWorkerSafetyRound);
  const save = useServerFn(saveWorkerSafetyRound);
  const saveDeviation = useServerFn(saveWorkerSafetyDeviation);
  const sign = useServerFn(signWorkerSafetyRound);
  const resolve = useServerFn(resolveWorkerSafetyDeviation);
  const removeDraft = useServerFn(deleteWorkerSafetyDraft);
  const loadReport = useServerFn(loadWorkerSafetyRoundReport);
  const { data, isLoading, error } = useQuery({ queryKey: ["worker-safety-access", token], networkMode: "always", queryFn: async () => {
    // Utan täckning öppnas ronden med det senast hämtade beskedet; servern kontrollerar incheckningen igen när något skickas.
    const key = `rond-access:${token}`;
    try { const res = await load({ data: { token, page: 0 } }); if (res.rounds) void deviceStore.set(key, res).catch(() => {}); else void deviceStore.delete(key).catch(() => {}); return res; }
    catch (e) { const cached = isNetworkError(e) ? await deviceStore.get<Awaited<ReturnType<typeof load>>>(key) : null; if (!cached) throw e; return cached; }
  } });
  const projectId = data?.rounds?.project.id;

  const api = useMemo<SafetyRoundApi>(() => ({
    load: async ({ data: d }) => {
      const res = await load({ data: { token, page: d.page } });
      if (!res.rounds) throw new Error("Skyddsronden är inte tillgänglig");
      return res.rounds;
    },
    start: ({ data: payload }) => start({ data: { token, payload } }),
    save: ({ data: payload }) => save({ data: { token, payload } }),
    saveDeviation: ({ data: payload }) => saveDeviation({ data: { token, payload } }),
    sign: ({ data: payload }) => sign({ data: { token, payload } }),
    resolve: ({ data: payload }) => resolve({ data: { token, payload } }),
    removeDraft: ({ data: payload }) => removeDraft({ data: { token, payload } }),
    loadReport: ({ data: payload }) => loadReport({ data: { token, payload } }),
  }), [token, load, start, save, saveDeviation, sign, resolve, removeDraft, loadReport]);

  return (
    <main className="min-h-dvh bg-background px-4 pb-8 pt-4 text-foreground [--round-tabs-offset:0px]">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <img src={logo} alt="Byggliggaren" className="h-8 w-auto rounded-md object-contain" />
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground"><Link to="/checkin/$token" params={{ token }}><ArrowLeft className="h-4 w-4" />Till incheckningen</Link></Button>
        </div>
        {isLoading && <p className="text-sm text-muted-foreground">Laddar skyddsronden…</p>}
        {error && <p role="alert" className="text-sm text-destructive">Skyddsronden kunde inte öppnas. Kontrollera uppkopplingen och försök igen.</p>}
        {data?.denied && (
          <section className="rounded-lg border border-border bg-card p-4">
            <h1 className="text-xl font-semibold">Skyddsrond</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {data.denied === "not_checked_in" ? "Checka in på den här mobilen först. Skyddsronden öppnas för den som är incheckad och har rollen BAS-U eller Skyddsombud i projektet."
                : data.denied === "not_role" ? "Skyddsronden öppnas för den som har rollen BAS-U eller Skyddsombud i projektet. Be projektets administratör lägga till rollen på dig under Personer."
                : "Skyddsronden är inte tillgänglig för det här projektet."}
            </p>
            <Button asChild className="mt-4 h-11"><Link to="/checkin/$token" params={{ token }}>Till incheckningen</Link></Button>
          </section>
        )}
        {data?.rounds && projectId && <>
          <p className="mb-3 text-xs text-muted-foreground">{data.rounds.project.name} · inloggad via incheckning som {data.workerName}</p>
          <SafetyRoundView projectId={projectId} api={api} offlineScope={`w:${token}`} />
        </>}
      </div>
    </main>
  );
}
