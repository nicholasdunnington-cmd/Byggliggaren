// Restaurangboken: kom igång-guiden minns i webbläsaren att skylten skrivits ut eller surfplattan öppnats.
const EVENT = "restaurangboken:checkin-ready";
const key = (projectId: string) => `restaurangboken:qr-printed:${projectId}`;

export function readCheckinReady(projectId: string): boolean {
  try { return window.localStorage.getItem(key(projectId)) === "1"; } catch { return false; }
}

export function markCheckinReady(projectId: string) {
  try { window.localStorage.setItem(key(projectId), "1"); } catch { /* ignore */ }
  window.dispatchEvent(new Event(EVENT));
}

export function onCheckinReady(listener: () => void): () => void {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
