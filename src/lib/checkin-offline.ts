import { randomUuid } from "@/lib/random-uuid";
// Offline queue for check-in / check-out events.
// Events are stored in localStorage and flushed when the browser is online.
// The server function `recordCheckIn` accepts an optional `ts` so queued
// events are recorded with the time they actually happened.

const STORAGE_KEY = "checkin-queue:v1";

export type QueuedCheckin = {
  id: string; // client-generated to dedupe across retries
  token: string;
  employeeId: string;
  type: "in" | "out";
  ts: string; // ISO timestamp when the user tapped the button
  lat?: number;
  lng?: number;
  accuracy?: number;
  /** Gemensam stämpelklocka: följer med så att en köad stämpling räknas som surfplattans. */
  kiosk?: boolean;
  kioskKey?: string;
};

type Sender = (payload: {
  token: string;
  employeeId: string;
  type: "in" | "out";
  ts: string;
  lat?: number;
  lng?: number;
  accuracy?: number;
  kiosk?: boolean;
  kioskKey?: string;
}) => Promise<unknown>;

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

function readQueue(): QueuedCheckin[] {
  if (!isBrowser()) return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedCheckin[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(q: QueuedCheckin[]): void {
  if (!isBrowser()) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(q));
  } catch {
    /* quota — ignore */
  }
}

function newId(): string {
  try {
    return randomUuid();
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

export function getQueueSize(): number {
  return readQueue().length;
}

export function enqueueCheckin(item: Omit<QueuedCheckin, "id">): QueuedCheckin {
  const entry: QueuedCheckin = { id: newId(), ...item };
  const q = readQueue();
  q.push(entry);
  writeQueue(q);
  return entry;
}

function isNetworkError(err: unknown): boolean {
  if (!err) return false;
  const msg = err instanceof Error ? err.message : String(err);
  return /network|fetch|failed to fetch|offline|load failed|timeout/i.test(msg);
}

let flushing = false;

export async function flushQueue(send: Sender): Promise<{ sent: number; remaining: number }> {
  if (!isBrowser()) return { sent: 0, remaining: 0 };
  if (flushing) return { sent: 0, remaining: readQueue().length };
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { sent: 0, remaining: readQueue().length };
  }
  flushing = true;
  let sent = 0;
  try {
    let queue = readQueue();
    while (queue.length > 0) {
      const item = queue[0];
      try {
        await send({
          token: item.token,
          employeeId: item.employeeId,
          type: item.type,
          ts: item.ts,
          lat: item.lat,
          lng: item.lng,
          accuracy: item.accuracy,
          kiosk: item.kiosk,
          kioskKey: item.kioskKey,
        });
        // On success, drop this item and persist immediately.
        queue = readQueue().filter((q) => q.id !== item.id);
        writeQueue(queue);
        sent += 1;
      } catch (err) {
        if (isNetworkError(err)) {
          // Still offline — stop and try again later.
          break;
        }
        // Server rejected (e.g. inactive project, invalid employee). Drop it
        // so the queue doesn't get stuck on a poison message.
        queue = readQueue().filter((q) => q.id !== item.id);
        writeQueue(queue);
      }
    }
    return { sent, remaining: readQueue().length };
  } finally {
    flushing = false;
  }
}

/**
 * Send immediately if online, otherwise enqueue.
 * Returns `"sent"` on success, `"queued"` if it was stored for later,
 * or throws for real (non-network) server errors.
 */
export async function sendOrQueueCheckin(
  send: Sender,
  item: Omit<QueuedCheckin, "id">,
): Promise<"sent" | "queued"> {
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  if (offline) {
    enqueueCheckin(item);
    return "queued";
  }
  try {
    await send({
      token: item.token,
      employeeId: item.employeeId,
      type: item.type,
      ts: item.ts,
      lat: item.lat,
      lng: item.lng,
      accuracy: item.accuracy,
      kiosk: item.kiosk,
      kioskKey: item.kioskKey,
    });
    return "sent";
  } catch (err) {
    if (isNetworkError(err)) {
      enqueueCheckin(item);
      return "queued";
    }
    throw err;
  }
}

/**
 * Install a global "online" listener that flushes the queue whenever
 * the browser regains connectivity. Idempotent — safe to call multiple times.
 */
let installed = false;
export function installOfflineFlusher(send: Sender): void {
  if (!isBrowser() || installed) return;
  installed = true;
  const run = () => {
    void flushQueue(send);
  };
  window.addEventListener("online", run);
  window.addEventListener("focus", run);
  // Try once now in case there is a pending queue from a previous visit.
  run();
}
