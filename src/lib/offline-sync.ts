/** Skickar det som sparats i telefonen utan täckning (Entreprenaddagbok och skyddsrond) när täckningen är tillbaka. */
import { useEffect, useState } from "react";
import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { saveDiary } from "./diary.functions";
import { saveSafetyDeviation, saveSafetyRound, startSafetyRound } from "./safety-round.functions";
import { localDate } from "./hours";
import { isOffline } from "./offline-store";
import { syncDiaryDrafts, syncRounds, type RoundSyncApi, type SyncResult } from "./offline-work";

const listeners = new Set<(projectIds: string[]) => void>();
/** Öppna sidor får veta att deras sparade ändringar nu ligger på servern. */
export function onOfflineSynced(listener: (projectIds: string[]) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

const dayLabel = (date?: string) => (date ? new Date(`${date}T12:00:00Z`).toLocaleDateString("sv-SE", { day: "numeric", month: "long", timeZone: "UTC" }) : "");
function report(qc: QueryClient, result: SyncResult) {
  for (const item of result.sent) {
    void qc.invalidateQueries({ queryKey: [item.kind === "diary" ? "diary" : "safety-rounds", item.projectId] });
    if (item.kind === "diary") void qc.invalidateQueries({ queryKey: ["diary-month", item.projectId] });
    toast.success(item.kind === "diary" ? `Dagsrapporten för ${dayLabel(item.date)} är skickad` : "Skyddsronden är skickad");
  }
  for (const item of result.failed) {
    void qc.invalidateQueries({ queryKey: [item.kind === "diary" ? "diary" : "safety-rounds", item.projectId] });
    toast.error(item.kind === "diary"
      ? `Dagsrapporten för ${dayLabel(item.date)} kunde inte skickas: ${item.message} Texten finns kvar i telefonen.`
      : `Skyddsronden kunde inte skickas: ${item.message} Det du fyllt i finns kvar i telefonen.`);
  }
  if (result.sent.length) { const ids = [...new Set(result.sent.map((i) => i.projectId))]; listeners.forEach((l) => l(ids)); }
}

/** undefined medan inloggningen läses, null utan konto. */
export function useUserScope(): string | null | undefined {
  const [scope, setScope] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let cancelled = false;
    void supabase.auth.getSession().then(({ data }) => { if (!cancelled) setScope(data.session?.user ? `u:${data.session.user.id}` : null); }).catch(() => { if (!cancelled) setScope(null); });
    return () => { cancelled = true; };
  }, []);
  return scope;
}

function useSyncTriggers(run: (() => void) | null) {
  useEffect(() => {
    if (!run) return;
    const go = () => { if (!isOffline()) run(); };
    const visible = () => { if (document.visibilityState === "visible") go(); };
    window.addEventListener("online", go);
    window.addEventListener("focus", go);
    document.addEventListener("visibilitychange", visible);
    const timer = window.setInterval(go, 60_000);
    go();
    return () => { window.removeEventListener("online", go); window.removeEventListener("focus", go); document.removeEventListener("visibilitychange", visible); window.clearInterval(timer); };
  }, [run]);
}

/** Inloggad användare: skickar köade dagsrapporter och ronder var man än är i appen. */
export function useOfflineSync(userId: string | null) {
  const qc = useQueryClient();
  const save = useServerFn(saveDiary);
  const start = useServerFn(startSafetyRound);
  const saveRound = useServerFn(saveSafetyRound);
  const saveDeviation = useServerFn(saveSafetyDeviation);
  const [run, setRun] = useState<(() => void) | null>(null);
  useEffect(() => {
    if (!userId) { setRun(null); return; }
    const scope = `u:${userId}`;
    setRun(() => () => {
      void syncDiaryDrafts(save, scope).then((r) => report(qc, r)).catch(() => {});
      void syncRounds({ start, save: saveRound, saveDeviation }, scope, localDate(new Date().toISOString())).then((r) => report(qc, r)).catch(() => {});
    });
  }, [userId, qc, save, start, saveRound, saveDeviation]);
  useSyncTriggers(run);
}

/** Skyddsrondens egen sida, även för incheckad BAS-U/skyddsombud utan konto. */
export function useRoundOfflineSync(api: RoundSyncApi, scope: string | null | undefined) {
  const qc = useQueryClient();
  const [run, setRun] = useState<(() => void) | null>(null);
  useEffect(() => {
    if (!scope) { setRun(null); return; }
    setRun(() => () => { void syncRounds(api, scope, localDate(new Date().toISOString())).then((r) => report(qc, r)).catch(() => {}); });
  }, [api, scope, qc]);
  useSyncTriggers(run);
}
