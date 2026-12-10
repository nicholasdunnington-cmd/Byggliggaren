/** Browser-safe: det som skrivs i Entreprenaddagboken och skyddsronden utan täckning sparas i telefonen och skickas när täckningen är tillbaka. */
import { deviceStore, isNetworkError, type OfflineStore } from "./offline-store";
import { newRoundItems, type Participant, type RoundItem, type TemplateItem } from "./safety-round";

export type SyncItem = { kind: "diary" | "round"; projectId: string; date?: string };
export type SyncResult = { sent: SyncItem[]; failed: (SyncItem & { message: string })[]; waiting: number };
const emptyResult = (): SyncResult => ({ sent: [], failed: [], waiting: 0 });
const message = (err: unknown) => (err instanceof Error && err.message ? err.message : "Okänt fel");
const now = () => new Date().toISOString();

/* ---------- Senast hämtade sida, så att den går att visa utan täckning ---------- */

type DiaryDayShape = { readable: boolean; entry: unknown; attendance: unknown; people: unknown; safetyRounds: unknown };
/** En dag som aldrig hämtats visas tom utan täckning; närvaro och väder fylls i när rapporten skickas. */
export function diaryOfflineDay<T extends DiaryDayShape>(last: T): T {
  return { ...last, entry: null, attendance: { rows: [], unresolved: 0, open: 0 }, people: [], safetyRounds: [] } as T;
}
export async function loadDiaryDay<T extends DiaryDayShape>(load: () => Promise<T>, scope: string | null, projectId: string, date: string, page: number, store: OfflineStore = deviceStore): Promise<T & { offline: boolean }> {
  if (!scope) return { ...(await load()), offline: false };
  const dayKey = `diary-day:${scope}:${projectId}:${date}`;
  const lastKey = `diary-last:${scope}:${projectId}`;
  try {
    const data = await load();
    if (page === 0) { void store.set(dayKey, data).catch(() => {}); void store.set(lastKey, data).catch(() => {}); }
    return { ...data, offline: false };
  } catch (err) {
    if (!isNetworkError(err)) throw err;
    const day = await store.get<T>(dayKey);
    if (day) return { ...day, offline: true };
    const last = await store.get<T>(lastKey);
    if (last?.readable) return { ...diaryOfflineDay(last), offline: true };
    throw err;
  }
}

/* ---------- Entreprenaddagbok ---------- */

export type DiaryFields = { work: string; obstacles: string; incidents: string; instructions: string; deliveries: string; weather: string };
export type DiaryDraftPhoto = { path?: string; base64?: string };
/** queued = användaren har tryckt Spara utan täckning; annars är det bara ett skydd mot att text försvinner. */
export type DiaryDraft = { projectId: string; date: string; fields: DiaryFields; photos: DiaryDraftPhoto[]; baseUpdatedAt: string | null; changedAt: string; queued: boolean; error?: string; failedAt?: string };
const diaryKey = (scope: string, projectId: string, date: string) => `diary:${scope}:${projectId}:${date}`;
export const getDiaryDraft = (scope: string, projectId: string, date: string, store: OfflineStore = deviceStore) => store.get<DiaryDraft>(diaryKey(scope, projectId, date));
export const putDiaryDraft = (scope: string, draft: DiaryDraft, store: OfflineStore = deviceStore) => store.set(diaryKey(scope, draft.projectId, draft.date), draft);
export const dropDiaryDraft = (scope: string, projectId: string, date: string, store: OfflineStore = deviceStore) => store.delete(diaryKey(scope, projectId, date));
/** conflict = någon annan har sparat dagen efter att utkastet skrevs; det skickas då aldrig av sig självt. */
export function diaryDraftState(draft: Pick<DiaryDraft, "baseUpdatedAt">, serverUpdatedAt: string | null): "restore" | "conflict" {
  return draft.baseUpdatedAt === serverUpdatedAt ? "restore" : "conflict";
}

export type DiarySave = (opts: { data: { projectId: string; date: string; expectedUpdatedAt: string | null; photos: DiaryDraftPhoto[] } & DiaryFields }) => Promise<{ updatedAt?: string | null } | unknown>;
let diaryBusy = false;
/** Skickar köade dagsrapporter med den version de skrevs mot, så att någon annans ändring aldrig skrivs över i tysthet. Text raderas aldrig vid avslag. */
export async function syncDiaryDrafts(save: DiarySave, scope: string, store: OfflineStore = deviceStore): Promise<SyncResult> {
  const result = emptyResult();
  if (diaryBusy) return result;
  diaryBusy = true;
  try {
    for (const key of await store.keys(`diary:${scope}:`)) {
      const draft = await store.get<DiaryDraft>(key);
      if (!draft?.queued || draft.failedAt === draft.changedAt) continue;
      const item: SyncItem = { kind: "diary", projectId: draft.projectId, date: draft.date };
      try {
        const saved = await save({ data: { projectId: draft.projectId, date: draft.date, ...draft.fields, expectedUpdatedAt: draft.baseUpdatedAt, photos: draft.photos } });
        const current = await store.get<DiaryDraft>(key);
        if (current && current.changedAt !== draft.changedAt) {
          // Ändrat medan rapporten skickades: behåll det nya ovanpå den nyss sparade versionen.
          const updatedAt = (saved as { updatedAt?: string | null } | null)?.updatedAt;
          if (typeof updatedAt === "string") await store.set(key, { ...current, baseUpdatedAt: updatedAt });
        } else await store.delete(key);
        result.sent.push(item);
      } catch (err) {
        if (isNetworkError(err)) { result.waiting += 1; break; }
        await store.set(key, { ...draft, error: message(err), failedAt: draft.changedAt });
        result.failed.push({ ...item, message: message(err) });
      }
    }
    return result;
  } finally { diaryBusy = false; }
}

/* ---------- Skyddsrond ---------- */

/** Rond som startats utan täckning och ännu inte finns på servern. */
export const LOCAL_ROUND = "local";
export type RoundState = { items: RoundItem[]; date: string; responsibleName: string; repName: string; participants: Participant[]; note: string };
export type RoundDraft = { projectId: string; roundId: string; state: RoundState; changedAt: string; error?: string; failedAt?: string };
export type QueuedDeviation = { projectId: string; roundId: string; itemId: string; description: string; action: string; responsible: string; dueDate: string | null; photo: { path: string } | { base64: string } | null; changedAt: string; failedAt?: string };
const roundKey = (scope: string, projectId: string) => `round:${scope}:${projectId}`;
const deviationPrefix = (scope: string, projectId: string) => `rounddev:${scope}:${projectId}:`;
export const getRoundDraft = (scope: string, projectId: string, store: OfflineStore = deviceStore) => store.get<RoundDraft>(roundKey(scope, projectId));
export const putRoundDraft = (scope: string, draft: RoundDraft, store: OfflineStore = deviceStore) => store.set(roundKey(scope, draft.projectId), draft);
export const dropRoundDraft = (scope: string, projectId: string, store: OfflineStore = deviceStore) => store.delete(roundKey(scope, projectId));
export const putQueuedDeviation = (scope: string, d: QueuedDeviation, store: OfflineStore = deviceStore) => store.set(`${deviationPrefix(scope, d.projectId)}${d.itemId}`, d);
export const dropQueuedDeviation = (scope: string, projectId: string, itemId: string, store: OfflineStore = deviceStore) => store.delete(`${deviationPrefix(scope, projectId)}${itemId}`);
export async function listQueuedDeviations(scope: string, projectId: string, store: OfflineStore = deviceStore): Promise<QueuedDeviation[]> {
  const list: QueuedDeviation[] = [];
  for (const key of await store.keys(deviationPrefix(scope, projectId))) { const d = await store.get<QueuedDeviation>(key); if (d) list.push(d); }
  return list;
}
export async function dropRoundWork(scope: string, projectId: string, store: OfflineStore = deviceStore) {
  await store.delete(roundKey(scope, projectId));
  for (const key of await store.keys(deviationPrefix(scope, projectId))) await store.delete(key);
}
/** Ny rond utan täckning: samma checklista och namnförslag som servern skulle ha gett. */
export function localRoundState(template: TemplateItem[], suggest: { responsible: string[]; rep: string[]; participants: Participant[] }, today: string): RoundState {
  return { items: newRoundItems(template), date: today, responsibleName: suggest.responsible[0] ?? "", repName: suggest.rep[0] ?? "", participants: suggest.participants, note: "" };
}

export async function loadRoundsOffline<T>(load: () => Promise<T>, scope: string | null, projectId: string, page: number, store: OfflineStore = deviceStore): Promise<T & { offline: boolean; local: RoundDraft | null; queued: QueuedDeviation[] }> {
  if (!scope) return { ...(await load()), offline: false, local: null, queued: [] };
  const cacheKey = `rounds-last:${scope}:${projectId}`;
  let data: T; let offline = false;
  try {
    data = await load();
    if (page === 0) void store.set(cacheKey, data).catch(() => {});
  } catch (err) {
    if (!isNetworkError(err)) throw err;
    const cached = await store.get<T>(cacheKey);
    if (!cached) throw err;
    data = cached; offline = true;
  }
  return { ...data, offline, local: await getRoundDraft(scope, projectId, store), queued: await listQueuedDeviations(scope, projectId, store) };
}

export type RoundSyncApi = {
  start: (opts: { data: { projectId: string } }) => Promise<{ id: string }>;
  save: (opts: { data: { projectId: string; roundId: string } & RoundState }) => Promise<unknown>;
  saveDeviation: (opts: { data: Omit<QueuedDeviation, "changedAt" | "failedAt"> }) => Promise<unknown>;
};
let roundsBusy = false;
/** Skickar ronden i samma ordning som på sidan: starta (om den startats utan täckning), spara checklistan, sedan avvikelserna. */
export async function syncRounds(api: RoundSyncApi, scope: string, today: string, store: OfflineStore = deviceStore): Promise<SyncResult> {
  const result = emptyResult();
  if (roundsBusy) return result;
  roundsBusy = true;
  try {
    const projects = new Set<string>();
    for (const key of await store.keys(`round:${scope}:`)) projects.add(key.slice(`round:${scope}:`.length));
    for (const key of await store.keys(`rounddev:${scope}:`)) projects.add(key.slice(`rounddev:${scope}:`.length).split(":")[0] ?? "");
    for (const projectId of projects) {
      if (!projectId) continue;
      const item: SyncItem = { kind: "round", projectId };
      const draft = await getRoundDraft(scope, projectId, store);
      if (draft && draft.failedAt === draft.changedAt) continue;
      let failing: QueuedDeviation | null = null;
      try {
        let roundId = draft?.roundId ?? null;
        if (draft) {
          let state = draft.state;
          if (roundId === LOCAL_ROUND) { roundId = (await api.start({ data: { projectId } })).id; state = { ...state, date: today }; }
          await api.save({ data: { projectId, roundId: roundId ?? "", ...state } });
        }
        let sentDeviation = false;
        for (const d of await listQueuedDeviations(scope, projectId, store)) {
          const stillDeviation = !draft || draft.state.items.some((i) => i.id === d.itemId && i.status === "deviation");
          const target = d.roundId === LOCAL_ROUND ? roundId : d.roundId;
          if (!stillDeviation || !target || target === LOCAL_ROUND) { await dropQueuedDeviation(scope, projectId, d.itemId, store); continue; }
          if (d.failedAt === d.changedAt) continue;
          failing = d;
          await api.saveDeviation({ data: { projectId, roundId: target, itemId: d.itemId, description: d.description, action: d.action, responsible: d.responsible, dueDate: d.dueDate, photo: d.photo } });
          failing = null; sentDeviation = true;
          await dropQueuedDeviation(scope, projectId, d.itemId, store);
        }
        if (draft) {
          const current = await getRoundDraft(scope, projectId, store);
          if (current && current.changedAt === draft.changedAt) await dropRoundDraft(scope, projectId, store);
        }
        if (draft || sentDeviation) result.sent.push(item);
      } catch (err) {
        if (isNetworkError(err)) { result.waiting += 1; break; }
        if (draft) await putRoundDraft(scope, { ...draft, error: message(err), failedAt: draft.changedAt }, store);
        else if (failing) await putQueuedDeviation(scope, { ...failing, failedAt: failing.changedAt }, store);
        result.failed.push({ ...item, message: message(err) });
      }
    }
    return result;
  } finally { roundsBusy = false; }
}
export { now as offlineNow };
