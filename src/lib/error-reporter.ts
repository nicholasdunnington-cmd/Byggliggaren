import { logClientError } from "@/lib/error-logs.functions";
import { supabase } from "@/integrations/supabase/client";
import { isHarmlessError } from "@/lib/error-log-policy";

let installed = false;
const recent = new Map<string, number>();
const DEDUPE_MS = 5000;

// Benign / expected client-side errors we should NOT log to the server.
// Matched case-insensitively as substrings on the message.
const IGNORED_MESSAGE_PATTERNS = [
  "invalid refresh token",
  "refresh token not found",
  "auth session missing",
  "already been used", // refresh token already used (race)
  "[vite]", // Vite HMR / dev server informational logs
  "[hmr]", // Vite HMR updates
  "download the react devtools",
  "react devtools",
  // Browser extension noise (Norton/McAfee/Outlook add-ins on Chrome/Windows)
  "object not found matching id",
  "the object can not be found here",
  "object can not be found here",
  "methodname:update",
  "extension context invalidated",
  "chrome-extension://",
  "moz-extension://",
  "safari-extension://",
  // Transient network drops (Safari/iOS wording when a fetch is aborted because
  // the phone lost signal, switched network, or the tab was backgrounded).
  "load failed",
  "network error",
  "networkerror when attempting to fetch",
  "the network connection was lost",
  "failed to fetch",
  "cancelled",
  "annullerad",
  // Browser layout timing noise — a ResizeObserver measured during a frame
  // whose layout then changed again before delivery. Harmless; Chrome logs it.
  "resizeobserver loop completed with undelivered notifications",
  "resizeobserver loop limit exceeded",
];


function isIgnoredMessage(message: string) {
  const m = message.toLowerCase();
  return IGNORED_MESSAGE_PATTERNS.some((p) => m.includes(p));
}

// Stale-chunk detection: after a redeploy, old clients hold references to
// hashed JS filenames that no longer exist. The dynamic import throws
// "Failed to fetch dynamically imported module" / "Importing a module script
// failed" / "error loading dynamically imported module". A one-shot hard
// reload fetches the new index.html and its current chunk URLs.
const STALE_CHUNK_PATTERNS = [
  "failed to fetch dynamically imported module",
  "importing a module script failed",
  "error loading dynamically imported module",
  "failed to import",
];

// React-internals failure: two halves of the running page end up bound to two
// different copies of React's module graph (a dependency re-optimisation or a
// hot update replaces part of the tree that is already mounted). The copy that
// is rendering no longer owns the hook dispatcher, so React's internal lookup
// reads null and the whole page blanks:
// "null is not an object (evaluating 'resolveDispatcher().use')" on Safari and
// "Cannot read properties of null (reading 'use')" on Chrome. No app code can
// reach this state — only a fresh document load can — so the same one-shot
// reload that heals a stale chunk is used here too.
const MODULE_MISMATCH_PATTERNS = [
  "resolvedispatcher",
  "cannot read properties of null (reading 'use')",
  "cannot read property 'use' of null",
];

function isStaleChunkMessage(message: string) {
  const m = message.toLowerCase();
  return (
    STALE_CHUNK_PATTERNS.some((p) => m.includes(p)) ||
    MODULE_MISMATCH_PATTERNS.some((p) => m.includes(p))
  );
}

const RELOAD_FLAG = "bl_stale_chunk_reload_at";
function reloadForStaleChunk() {
  if (typeof window === "undefined") return;
  try {
    const last = Number(sessionStorage.getItem(RELOAD_FLAG) ?? "0");
    // Only reload once per 30s to avoid loops if the new build is also broken.
    if (Date.now() - last < 30_000) return;
    sessionStorage.setItem(RELOAD_FLAG, String(Date.now()));
  } catch {
    /* private mode – best effort */
  }
  window.location.reload();
}

/**
 * A stale/invalid refresh token in localStorage cannot recover on its own —
 * every subsequent auth call re-throws the same error. Clear the local
 * session so the app returns to a clean signed-out state.
 */
let clearing = false;
async function clearStaleSupabaseSession() {
  if (clearing) return;
  clearing = true;
  try {
    await supabase.auth.signOut({ scope: "local" } as { scope: "local" });
  } catch {
    /* ignore */
  } finally {
    clearing = false;
  }
}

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
    if (!message || isHarmlessError({ ...input, message })) return;
    if (isStaleChunkMessage(message)) {
      // Either an old client referencing a hashed chunk that no longer exists
      // after a redeploy, or a page whose module graph split across two React
      // copies. Both are unfixable from inside the running document; reload
      // once to pick up a coherent build and don't log the noise.
      reloadForStaleChunk();
      return;
    }
    if (isIgnoredMessage(message)) {
      // Self-heal: wipe the stale local session so this can't recur.
      if (/refresh token|auth session missing/i.test(message)) {
        void clearStaleSupabaseSession();
      }
      return;
    }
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
    // "Script error." utan fel-objekt kommer från skript på andra domäner
    // (t.ex. Google-taggen, webbläsartillägg, inbyggda appwebbläsare). Webbläsaren
    // döljer all information om dem, så de går inte att åtgärda och loggas inte.
    if (!err && /^script error\.?$/i.test(message.trim())) return;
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
    let serialized = "";
    try {
      serialized = typeof reason === "string" ? reason : JSON.stringify(reason) ?? "";
    } catch {
      serialized = "";
    }
    const message = (reason && (reason.message || serialized)) || "";
    // Tomma avvisningar ({} , null, [], "") bär ingen information och kommer
    // nästan alltid från webbläsartillägg eller avbrutna nätverksanrop.
    // De loggas inte – de går inte att åtgärda och dränker riktiga fel.
    const empty = ["", "{}", "[]", "null", "undefined"];
    if (empty.includes(String(message).trim())) return;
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
      // Router/React can catch the crash and log a format string before the
      // Error. Include the actual message so recovery also works on that path.
      const loggedError = args.find((arg): arg is Error => arg instanceof Error);
      const message =
        first instanceof Error
          ? first.message
          : typeof first === "string"
          ? first
          : args.map((a) => (typeof a === "string" ? a : JSON.stringify(a))).join(" ");
      if (message && !message.includes("[reporter]")) {
        void reportError({
          message: (loggedError && !String(message).includes(loggedError.message)
            ? `${loggedError.message} — ${String(message)}`
            : String(message)).slice(0, 1000),
          // React/router often pass a format string first and the real Error
          // later. Preserve that error, or the callsite for string-only errors.
          stack: loggedError?.stack ?? new Error(String(message)).stack ?? null,
          source: "console.error",
        });
      }
    } catch {
      /* ignore */
    }
    origError.apply(console, args as []);
  };
}
