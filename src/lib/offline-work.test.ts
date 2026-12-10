import { describe, expect, it } from "vitest";
import { isNetworkError, memoryStore } from "./offline-store";
import {
  LOCAL_ROUND, diaryDraftState, getDiaryDraft, getRoundDraft, listQueuedDeviations, loadDiaryDay, putDiaryDraft, putQueuedDeviation, putRoundDraft, syncDiaryDrafts, syncRounds,
  type DiaryDraft, type RoundState,
} from "./offline-work";

const scope = "u:1";
const projectId = "11111111-1111-4111-8111-111111111111";
const noNet = () => Promise.reject(new TypeError("Failed to fetch"));
const draft = (over: Partial<DiaryDraft> = {}): DiaryDraft => ({
  projectId, date: "2026-12-10", fields: { work: "Gjutit platta", obstacles: "", incidents: "", instructions: "", deliveries: "", weather: "" },
  photos: [], baseUpdatedAt: null, changedAt: "2026-12-10T10:00:00.000Z", queued: true, ...over,
});

describe("utan täckning", () => {
  it("skiljer tappad täckning från serverns avslag", () => {
    expect(isNetworkError(new TypeError("Failed to fetch"))).toBe(true);
    expect(isNetworkError(new TypeError("Load failed"))).toBe(true);
    expect(isNetworkError(new Error("Rapporten har ändrats av någon annan. Ladda om innan du sparar."))).toBe(false);
    expect(isNetworkError(new Error("Entreprenaddagboken är låst för ändringar"))).toBe(false);
  });
});

describe("dagsrapport sparad i telefonen", () => {
  it("skickas med den version den skrevs mot och tas sedan bort", async () => {
    const store = memoryStore(); const calls: unknown[] = [];
    await putDiaryDraft(scope, draft({ baseUpdatedAt: "v1" }), store);
    const result = await syncDiaryDrafts(async (o) => { calls.push(o.data); return { updatedAt: "v2" }; }, scope, store);
    expect(calls).toEqual([expect.objectContaining({ projectId, date: "2026-12-10", work: "Gjutit platta", expectedUpdatedAt: "v1" })]);
    expect(result.sent).toEqual([{ kind: "diary", projectId, date: "2026-12-10" }]);
    expect(await getDiaryDraft(scope, projectId, "2026-12-10", store)).toBeNull();
  });
  it("skickar inte text som bara är ett osparat utkast", async () => {
    const store = memoryStore(); let calls = 0;
    await putDiaryDraft(scope, draft({ queued: false }), store);
    await syncDiaryDrafts(async () => { calls += 1; return {}; }, scope, store);
    expect(calls).toBe(0);
    expect(await getDiaryDraft(scope, projectId, "2026-12-10", store)).not.toBeNull();
  });
  it("ligger kvar och väntar när täckningen fortfarande saknas", async () => {
    const store = memoryStore();
    await putDiaryDraft(scope, draft(), store);
    const result = await syncDiaryDrafts(noNet, scope, store);
    expect(result).toEqual({ sent: [], failed: [], waiting: 1 });
    expect((await getDiaryDraft(scope, projectId, "2026-12-10", store))?.fields.work).toBe("Gjutit platta");
  });
  it("behåller texten när servern nekar och försöker inte igen förrän något ändrats", async () => {
    const store = memoryStore(); let calls = 0;
    const reject = async () => { calls += 1; throw new Error("Rapporten har ändrats av någon annan. Ladda om innan du sparar."); };
    await putDiaryDraft(scope, draft(), store);
    const first = await syncDiaryDrafts(reject, scope, store);
    expect(first.failed).toHaveLength(1);
    await syncDiaryDrafts(reject, scope, store);
    expect(calls).toBe(1);
    const kept = await getDiaryDraft(scope, projectId, "2026-12-10", store);
    expect(kept?.fields.work).toBe("Gjutit platta");
    expect(kept?.error).toContain("ändrats av någon annan");
  });
  it("skickar aldrig en annan användares text", async () => {
    const store = memoryStore(); let calls = 0;
    await putDiaryDraft("u:2", draft(), store);
    await syncDiaryDrafts(async () => { calls += 1; return {}; }, scope, store);
    expect(calls).toBe(0);
  });
  it("märker när någon annan har sparat dagen under tiden", () => {
    expect(diaryDraftState({ baseUpdatedAt: "v1" }, "v1")).toBe("restore");
    expect(diaryDraftState({ baseUpdatedAt: "v1" }, "v2")).toBe("conflict");
    expect(diaryDraftState({ baseUpdatedAt: null }, null)).toBe("restore");
  });
});

describe("dagboken utan täckning", () => {
  const day = { readable: true, entry: { id: "e" }, attendance: { rows: [{ company: "A", people: 2, hours: 8 }], unresolved: 0, open: 0 }, people: [{ name: "X" }], safetyRounds: [], history: [{ entry_date: "2026-12-09" }] };
  it("visar den senast hämtade dagen", async () => {
    const store = memoryStore();
    await loadDiaryDay(async () => day, scope, projectId, "2026-12-09", 0, store);
    const offline = await loadDiaryDay<typeof day>(noNet, scope, projectId, "2026-12-09", 0, store);
    expect(offline.offline).toBe(true);
    expect(offline.entry).toEqual({ id: "e" });
  });
  it("visar en tom dag för en dag som aldrig hämtats, utan en annan dags närvaro", async () => {
    const store = memoryStore();
    await loadDiaryDay(async () => day, scope, projectId, "2026-12-09", 0, store);
    const offline = await loadDiaryDay<typeof day>(noNet, scope, projectId, "2026-12-10", 0, store);
    expect(offline.offline).toBe(true);
    expect(offline.entry).toBeNull();
    expect(offline.attendance).toEqual({ rows: [], unresolved: 0, open: 0 });
    expect(offline.people).toEqual([]);
  });
  it("släpper igenom serverns avslag", async () => {
    const store = memoryStore();
    await loadDiaryDay(async () => day, scope, projectId, "2026-12-09", 0, store);
    await expect(loadDiaryDay(() => Promise.reject(new Error("Du har inte behörighet till entreprenaddagboken")), scope, projectId, "2026-12-09", 0, store)).rejects.toThrow("behörighet");
  });
});

describe("skyddsrond sparad i telefonen", () => {
  const state: RoundState = {
    items: [{ id: "a", category: "Ordning", label: "Fria vägar", status: "deviation" }, { id: "b", category: "Ordning", label: "Skyltning", status: "ok" }],
    date: "2026-12-09", responsibleName: "Anna", repName: "", participants: [], note: "",
  };
  const deviation = (itemId: string) => ({ projectId, roundId: LOCAL_ROUND, itemId, description: "Material i gången", action: "", responsible: "", dueDate: null, photo: null, changedAt: "t1" });
  it("startar ronden, sparar checklistan och skickar sedan avvikelserna till den riktiga ronden", async () => {
    const store = memoryStore(); const log: string[] = [];
    await putRoundDraft(scope, { projectId, roundId: LOCAL_ROUND, state, changedAt: "t1" }, store);
    await putQueuedDeviation(scope, deviation("a"), store);
    await putQueuedDeviation(scope, deviation("b"), store);
    const result = await syncRounds({
      start: async () => { log.push("start"); return { id: "round-1" }; },
      save: async (o) => { log.push(`save:${o.data.roundId}:${o.data.date}`); },
      saveDeviation: async (o) => { log.push(`deviation:${o.data.roundId}:${o.data.itemId}`); },
    }, scope, "2026-12-10", store);
    // Punkt b är inte längre en avvikelse och skickas därför aldrig; datumet blir dagens (ingen bakdatering).
    expect(log).toEqual(["start", "save:round-1:2026-12-10", "deviation:round-1:a"]);
    expect(result.sent).toEqual([{ kind: "round", projectId }]);
    expect(await getRoundDraft(scope, projectId, store)).toBeNull();
    expect(await listQueuedDeviations(scope, projectId, store)).toEqual([]);
  });
  it("behåller allt när täckningen fortfarande saknas", async () => {
    const store = memoryStore();
    await putRoundDraft(scope, { projectId, roundId: "round-1", state, changedAt: "t1" }, store);
    await putQueuedDeviation(scope, { ...deviation("a"), roundId: "round-1" }, store);
    const result = await syncRounds({ start: noNet, save: noNet, saveDeviation: noNet }, scope, "2026-12-10", store);
    expect(result.waiting).toBe(1);
    expect((await getRoundDraft(scope, projectId, store))?.state.items).toHaveLength(2);
    expect(await listQueuedDeviations(scope, projectId, store)).toHaveLength(1);
  });
  it("behåller det ifyllda när servern nekar", async () => {
    const store = memoryStore();
    await putRoundDraft(scope, { projectId, roundId: "round-1", state, changedAt: "t1" }, store);
    const result = await syncRounds({ start: noNet, save: () => Promise.reject(new Error("Skyddsronden är låst för ändringar")), saveDeviation: noNet }, scope, "2026-12-10", store);
    expect(result.failed).toEqual([{ kind: "round", projectId, message: "Skyddsronden är låst för ändringar" }]);
    expect((await getRoundDraft(scope, projectId, store))?.error).toBe("Skyddsronden är låst för ändringar");
  });
});
