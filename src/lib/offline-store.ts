/** Browser-safe: liten nyckel/värde-lagring i telefonen (IndexedDB) för arbete som görs utan täckning. */
export type OfflineStore = {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<void>;
  keys(prefix: string): Promise<string[]>;
};

const DB_NAME = "offline-work";
const STORE = "kv";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") { reject(new Error("Lagring i telefonen saknas")); return; }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore(STORE); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Lagringen i telefonen kunde inte öppnas"));
  });
}
async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error ?? new Error("Lagringen i telefonen misslyckades"));
      tx.onabort = () => reject(tx.error ?? new Error("Lagringen i telefonen avbröts"));
    });
  } finally { db.close(); }
}

/** Läsningar tål att lagringen saknas; skrivningar kastar, så att ingen lovas att något är sparat när det inte är det. */
export const deviceStore: OfflineStore = {
  async get<T>(key: string) { try { return ((await run("readonly", (s) => s.get(key))) as T | undefined) ?? null; } catch { return null; } },
  async set(key, value) { await run("readwrite", (s) => s.put(value, key)); },
  async delete(key) { await run("readwrite", (s) => s.delete(key)); },
  async keys(prefix) {
    try { return (await run("readonly", (s) => s.getAllKeys(IDBKeyRange.bound(prefix, `${prefix}\uffff`)))).map(String); } catch { return []; }
  },
};

/** Lagring i minnet, för tester. */
export function memoryStore(): OfflineStore {
  const map = new Map<string, string>();
  return {
    async get<T>(key: string) { const raw = map.get(key); return raw === undefined ? null : (JSON.parse(raw) as T); },
    async set(key, value) { map.set(key, JSON.stringify(value)); },
    async delete(key) { map.delete(key); },
    async keys(prefix) { return [...map.keys()].filter((k) => k.startsWith(prefix)).sort(); },
  };
}

/** Sant när anropet aldrig nådde servern (ingen täckning). Serverns egna avslag är inte nätverksfel. */
export function isNetworkError(err: unknown): boolean {
  if (!err) return false;
  const message = err instanceof Error ? err.message : String(err);
  return /failed to fetch|fetch failed|load failed|networkerror|network error|network request failed|network connection|internet connection|timed out|timeout/i.test(message);
}
export function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}
