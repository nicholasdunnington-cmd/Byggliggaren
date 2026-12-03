/** Browser-safe: genvägarna på appikonen (håll fingret på ikonen) minns senaste incheckningssida och projekt på telefonen. */
const CHECKIN_KEY = "bl_last_checkin_token";
const PROJECT_KEY = "bl_last_project_id";
const TOKEN_RE = /^[A-Za-z0-9_-]{8,128}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const SHORTCUTS = ["stampla", "qr", "egenkontroll"] as const;
export type Shortcut = (typeof SHORTCUTS)[number];
export const isShortcut = (v: unknown): v is Shortcut => typeof v === "string" && (SHORTCUTS as readonly string[]).includes(v);

function read(key: string, re: RegExp): string | null {
  try {
    const v = window.localStorage.getItem(key);
    return v && re.test(v) ? v : null;
  } catch { return null; }
}
function write(key: string, value: string, re: RegExp) {
  try { if (re.test(value)) window.localStorage.setItem(key, value); } catch { /* privat läge */ }
}
export const rememberCheckinToken = (token: string) => write(CHECKIN_KEY, token, TOKEN_RE);
export const rememberProject = (id: string) => write(PROJECT_KEY, id, UUID_RE);

export type ShortcutTarget =
  | { kind: "checkin"; token: string }
  | { kind: "project"; id: string; page: "print" | "egenkontroll" }
  | { kind: "none"; hint: string };

/** Vart genvägen leder utifrån vad telefonen minns. Okända värden ger aldrig en trasig adress. */
export function resolveShortcut(shortcut: Shortcut, remembered: { token: string | null; projectId: string | null }): ShortcutTarget {
  const token = remembered.token && TOKEN_RE.test(remembered.token) ? remembered.token : null;
  const id = remembered.projectId && UUID_RE.test(remembered.projectId) ? remembered.projectId : null;
  if (shortcut === "stampla") {
    return token ? { kind: "checkin", token } : { kind: "none", hint: "Skanna arbetsplatsens QR-kod en gång med den här telefonen, så öppnar genvägen rätt sida nästa gång." };
  }
  if (shortcut === "qr") {
    return id ? { kind: "project", id, page: "print" } : { kind: "none", hint: "Öppna ett av dina projekt en gång, så visar genvägen dess QR-kod nästa gång." };
  }
  if (id) return { kind: "project", id, page: "egenkontroll" };
  // Personal utan eget konto öppnar egenkontrollen från incheckningssidan.
  return token ? { kind: "checkin", token } : { kind: "none", hint: "Öppna verksamheten eller skanna QR-koden en gång, så öppnar genvägen egenkontrollen nästa gång." };
}
export const rememberedShortcutState = () => ({ token: read(CHECKIN_KEY, TOKEN_RE), projectId: read(PROJECT_KEY, UUID_RE) });
