/** Webbläsardelen av påminnelserna: frågar om lov och hämtar telefonens notisadress. Anropas bara från ett knapptryck. */
const SW_URL = "/push-sw.js";
const SW_SCOPE = "/push/";

export function pushSupported(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
export function pushPermission(): NotificationPermission | "unsupported" {
  return pushSupported() ? Notification.permission : "unsupported";
}
/** Egen mobil – inte en gemensam dator eller surfplatta vid entrén. */
export function isPersonalPhone(): boolean {
  if (typeof window === "undefined") return false;
  const ua = navigator.userAgent || "";
  const phoneUa = /iPhone|iPod|Android.*Mobile|Mobile.*Android|Windows Phone/i.test(ua);
  const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  return phoneUa && coarse && Math.min(window.screen.width, window.screen.height) < 600;
}

function keyBytes(b64u: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64u.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(b64u.length / 4) * 4, "="));
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const b64u = (buf: ArrayBuffer | null) => (buf ? btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : "");

async function activeRegistration(): Promise<ServiceWorkerRegistration> {
  const reg = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
  if (reg.active) return reg;
  const worker = reg.installing ?? reg.waiting;
  if (!worker) return reg;
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error("timeout")), 10_000);
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated") { window.clearTimeout(timer); resolve(); }
      if (worker.state === "redundant") { window.clearTimeout(timer); reject(new Error("redundant")); }
    });
  });
  return reg;
}

export type PushKeys = { endpoint: string; p256dh: string; auth: string };
export type EnablePushResult = { status: "ok"; keys: PushKeys } | { status: "unsupported" | "denied" | "open-in-new-tab" | "error" };

export async function enablePush(publicKey: string, ask = true): Promise<EnablePushResult> {
  if (!pushSupported() || !publicKey) return { status: "unsupported" };
  try { if (window.top !== window.self) return { status: "open-in-new-tab" }; } catch { return { status: "open-in-new-tab" }; }
  try {
    const permission = Notification.permission === "granted" || !ask ? Notification.permission : await Notification.requestPermission();
    if (permission !== "granted") return { status: "denied" };
    const reg = await activeRegistration();
    const wanted = keyBytes(publicKey);
    let sub = await reg.pushManager.getSubscription();
    // En äldre prenumeration med annan nyckel kan inte användas: börja om.
    const current = sub?.options.applicationServerKey ? b64u(sub.options.applicationServerKey) : "";
    if (sub && current && current !== publicKey) { await sub.unsubscribe(); sub = null; }
    sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: wanted });
    const keys = { endpoint: sub.endpoint, p256dh: b64u(sub.getKey("p256dh")), auth: b64u(sub.getKey("auth")) };
    return keys.p256dh && keys.auth ? { status: "ok", keys } : { status: "error" };
  } catch {
    return { status: "error" };
  }
}

export async function currentPushEndpoint(): Promise<string | null> {
  if (!pushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
    return (await reg?.pushManager.getSubscription())?.endpoint ?? null;
  } catch { return null; }
}
