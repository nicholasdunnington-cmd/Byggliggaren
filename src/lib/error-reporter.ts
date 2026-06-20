import { logClientError } from "@/lib/error-logs.functions";

let installed = false;
const recent = new Map<string, number>();
const DEDUPE_MS = 5000;

function shouldSend(key: string) {
  const now = Date.now();
  const last = recent.get(key);
  if (last && now - last < DEDUPE_MS) return false;
  recent.set(key, now);
  if (recent.size > 200) {
    const cutoff = now - DEDUPE_MS;
    for (const [k, t] of recent) if (t < cutoff) recent.delete(k);
  }
  return true;
}

export async function reportError(input: {
  message: string;
  stack?: string | null;
  source?: string | null;
  reason?: string | null;
  path?: string | null;
}) {
  try {
    const message = (input.message || "").trim();
    if (!message) return;
    const path = input.path ?? (typeof window !== "undefined" ? window.location.pathname : null);
    const key = `${input.source ?? ""}|${path ?? ""}|${message.slice(0, 200)}`;
    if (!shouldSend(key)) return;
    await logClientError({
      data: {
        message,
        stack: input.stack ?? null,
        source: input.source ?? "client",
        reason: input.reason ?? null,
        path,
      },
    });
  } catch {
    /* swallow – never let the reporter itself crash */
  }
}

export function initErrorReporter() {
  if (installed || typeof window === "undefined") return;
  installed = true;

  window.addEventListener("error", (e) => {
    const err = (e as ErrorEvent).error;
    const message = err?.message || (e as ErrorEvent).message || "Unknown error";
    void reportError({
      message,
      stack: err?.stack ?? null,
      source: "window.error",
      reason: (e as ErrorEvent).filename
        ? `${(e as ErrorEvent).filename}:${(e as ErrorEvent).lineno}:${(e as ErrorEvent).colno}`
        : null,
    });
  });

  window.addEventListener("unhandledrejection", (e) => {
    const reason: any = (e as PromiseRejectionEvent).reason;
    const message =
      (reason && (reason.message || (typeof reason === "string" ? reason : JSON.stringify(reason)))) ||
      "Unhandled promise rejection";
    void reportError({
      message: String(message).slice(0, 1000),
      stack: reason?.stack ?? null,
      source: "unhandledrejection",
    });
  });

  const origError = console.error;
  console.error = (...args: unknown[]) => {
    try {
      const first = args[0];
      const message =
        first instanceof Error
          ? first.message
          : typeof first === "string"
          ? first
          : args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ");
      if (message && !message.includes("[reporter]")) {
        void reportError({
          message: String(message).slice(0, 1000),
          stack: first instanceof Error ? first.stack ?? null : null,
          source: "console.error",
        });
      }
    } catch {
      /* ignore */
    }
    origError.apply(console, args as []);
  };
}
