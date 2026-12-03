/** Skickar notiser till telefoner med den öppna webbstandarden (Web Push, RFC 8291/8292) – ingen extern tjänst eller konto behövs. */
import { isPushEndpoint } from "./checkout-reminder";

const enc = new TextEncoder();
type Bytes = Uint8Array<ArrayBuffer>;
const bytes = (n: number): Bytes => new Uint8Array(new ArrayBuffer(n));
export function b64u(data: ArrayBuffer | Uint8Array): string {
  const a = data instanceof Uint8Array ? data : new Uint8Array(data);
  let s = "";
  for (const b of a) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export function fromB64u(s: string): Bytes {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "="));
  const out = bytes(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function concat(...parts: Uint8Array[]): Bytes {
  const out = bytes(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

const PKCS8_P256 = fromB64u("MEECAQAwEwYHKoZIzj0CAQYIKoZIzj0DAQcEJzAlAgEBBCA");
export type Vapid = { publicKey: string; signKey: CryptoKey };
/** Nyckelparet härleds ur en slumpad hemlighet, så att den privata nyckeln aldrig behöver visas eller sparas i klartext. */
export async function vapidFromSeed(seed: string): Promise<Vapid> {
  for (let i = 0; i < 8; i++) {
    const d = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(`${seed}:${i}`)));
    try {
      const key = await crypto.subtle.importKey("pkcs8", concat(PKCS8_P256, d), { name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
      const jwk = await crypto.subtle.exportKey("jwk", key);
      if (!jwk.x || !jwk.y) continue;
      return { publicKey: b64u(concat(Uint8Array.of(4), fromB64u(jwk.x), fromB64u(jwk.y))), signKey: key };
    } catch { /* ogiltigt tal för kurvan (ytterst osannolikt): prova nästa */ }
  }
  throw new Error("Notisnyckeln kunde inte skapas");
}
let cached: { seed: string; vapid: Promise<Vapid> } | null = null;
export function getVapid(): Promise<Vapid> {
  const seed = process.env["WEB_PUSH_VAPID_SEED"];
  if (!seed) throw new Error("Notiser är inte konfigurerade");
  if (cached?.seed !== seed) cached = { seed, vapid: vapidFromSeed(seed) };
  return cached.vapid;
}

export async function vapidHeader(vapid: Vapid, endpoint: string, now: number) {
  const head = b64u(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64u(enc.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: "mailto:info@byggliggaren.com" })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, vapid.signKey, enc.encode(`${head}.${claims}`));
  return `vapid t=${head}.${claims}.${b64u(sig)}, k=${vapid.publicKey}`;
}

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, length: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey("raw", ikm as BufferSource, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: salt as BufferSource, info: info as BufferSource }, key, length * 8)) as Bytes;
}

/** Krypterar innehållet för mottagarens telefon (aes128gcm). Nyckelpar och salt kan anges i test. */
export async function encryptPush(payload: Uint8Array, p256dh: string, auth: string, fixed?: { keys: CryptoKeyPair; salt: Uint8Array }): Promise<Bytes> {
  const uaPublic = fromB64u(p256dh);
  const authSecret = fromB64u(auth);
  if (uaPublic.length !== 65 || authSecret.length < 16) throw new Error("Ogiltig notisnyckel");
  const keys = fixed?.keys ?? await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const salt = fixed?.salt ?? crypto.getRandomValues(bytes(16));
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", keys.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, keys.privateKey, 256));
  const ikm = await hkdf(authSecret, shared, concat(enc.encode("WebPush: info\0"), uaPublic, asPublic), 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, concat(payload, Uint8Array.of(2))));
  return concat(salt, Uint8Array.of(0, 0, 16, 0, asPublic.length), asPublic, cipher);
}

export type PushTarget = { endpoint: string; p256dh: string; auth: string };
export type PushMessage = { title: string; body: string; url: string; icon?: string; tag?: string };
/** `gone` betyder att telefonen har avslutat prenumerationen och att raden ska tas bort. */
export async function sendPush(target: PushTarget, message: PushMessage, ttlSeconds = 4 * 3600): Promise<{ ok: boolean; gone: boolean; status: number }> {
  if (!isPushEndpoint(target.endpoint)) return { ok: false, gone: true, status: 0 };
  try {
    const vapid = await getVapid();
    const body = await encryptPush(enc.encode(JSON.stringify(message)), target.p256dh, target.auth);
    const res = await fetch(target.endpoint, {
      method: "POST",
      headers: {
        Authorization: await vapidHeader(vapid, target.endpoint, Date.now()),
        "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: String(ttlSeconds), Urgency: "high",
      },
      body,
    });
    if (!res.ok) console.error(`push failed [${res.status}]: ${(await res.text()).slice(0, 300)}`);
    return { ok: res.ok, gone: res.status === 404 || res.status === 410, status: res.status };
  } catch (e) {
    console.error("push failed", e instanceof Error ? e.message : e);
    return { ok: false, gone: false, status: 0 };
  }
}
