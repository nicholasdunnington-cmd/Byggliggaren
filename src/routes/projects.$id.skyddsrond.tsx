import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMemo } from "react";
import { SafetyRoundView, type SafetyRoundApi } from "@/components/safety-round/SafetyRoundView";
import { useUserScope } from "@/lib/offline-sync";
import { deleteSafetyDraft, loadSafetyRoundReport, loadSafetyRounds, resolveSafetyDeviation, saveSafetyDeviation, saveSafetyRound, signSafetyRound, startSafetyRound } from "@/lib/safety-round.functions";

export const Route = createFileRoute("/projects/$id/skyddsrond")({
  head: () => ({ meta: [
    { title: "Skyddsrond – checklista och protokoll | Byggliggaren" },
    { name: "description", content: "Gå skyddsronden i mobilen med checklista, avvikelser med foto och ett godkänt PDF-protokoll." },
    { property: "og:title", content: "Skyddsrond – checklista och protokoll | Byggliggaren" },
    { property: "og:description", content: "Checklista, avvikelser och protokoll för skyddsronden i byggprojektet." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex" },
  ] }),
  component: SafetyRoundRoute,
});

function SafetyRoundRoute() {
  const { id } = Route.useParams();
  const load = useServerFn(loadSafetyRounds);
  const start = useServerFn(startSafetyRound);
  const save = useServerFn(saveSafetyRound);
  const saveDeviation = useServerFn(saveSafetyDeviation);
  const sign = useServerFn(signSafetyRound);
  const resolve = useServerFn(resolveSafetyDeviation);
  const removeDraft = useServerFn(deleteSafetyDraft);
  const loadReport = useServerFn(loadSafetyRoundReport);
  const api = useMemo<SafetyRoundApi>(() => ({ load, start, save, saveDeviation, sign, resolve, removeDraft, loadReport }), [load, start, save, saveDeviation, sign, resolve, removeDraft, loadReport]);
  const scope = useUserScope();
  return <SafetyRoundView projectId={id} api={api} offlineScope={scope} />;
}
