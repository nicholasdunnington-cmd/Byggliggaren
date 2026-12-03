import { describe, expect, it } from "vitest";
import { b64u, encryptPush, fromB64u, vapidFromSeed, vapidHeader } from "./web-push.server";

const enc = new TextEncoder();
const hkdf = async (salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, len: number) => {
  const key = await crypto.subtle.importKey("raw", ikm as BufferSource, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: salt as BufferSource, info: info as BufferSource }, key, len * 8));
};
const join = (...p: Uint8Array[]) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };

/** Telefonens sida av RFC 8291, skriven fristående från koden som testas. */
async function decryptAsPhone(body: Uint8Array, phone: CryptoKeyPair, auth: Uint8Array) {
  const salt = body.slice(0, 16);
  const idLen = body[20]!;
  const serverPublic = body.slice(21, 21 + idLen);
  const cipher = body.slice(21 + idLen);
  const phonePublic = new Uint8Array(await crypto.subtle.exportKey("raw", phone.publicKey));
  const serverKey = await crypto.subtle.importKey("raw", serverPublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: serverKey }, phone.privateKey, 256));
  const ikm = await hkdf(auth, shared, join(enc.encode("WebPush: info\0"), phonePublic, serverPublic), 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce }, key, cipher));
  return { text: new TextDecoder().decode(plain.slice(0, -1)), delimiter: plain[plain.length - 1], recordSize: new DataView(body.buffer).getUint32(16) };
}

describe("påminnelser till telefonen", () => {
  it("krypterar så att bara mottagarens telefon kan läsa notisen", async () => {
    const phone = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    const auth = crypto.getRandomValues(new Uint8Array(16));
    const message = JSON.stringify({ title: "Glömt checka ut?", body: "Du är fortfarande incheckad på Kv. Åsen." });
    const body = await encryptPush(enc.encode(message), b64u(await crypto.subtle.exportKey("raw", phone.publicKey)), b64u(auth));
    const opened = await decryptAsPhone(body, phone, auth);
    expect(opened.text).toBe(message);
    expect(opened.delimiter).toBe(2);
    expect(opened.recordSize).toBe(4096);

    const other = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    await expect(decryptAsPhone(body, other, auth)).rejects.toThrow();
  });

  it("avvisar ogiltiga nycklar från telefonen", async () => {
    await expect(encryptPush(enc.encode("x"), b64u(new Uint8Array(10)), b64u(new Uint8Array(16)))).rejects.toThrow("Ogiltig notisnyckel");
  });

  it("ger samma avsändarnyckel för samma hemlighet och en signatur som notistjänsten kan kontrollera", async () => {
    const a = await vapidFromSeed("hemlighet-1");
    const b = await vapidFromSeed("hemlighet-1");
    const c = await vapidFromSeed("hemlighet-2");
    expect(a.publicKey).toBe(b.publicKey);
    expect(a.publicKey).not.toBe(c.publicKey);
    const pub = fromB64u(a.publicKey);
    expect(pub.length).toBe(65);
    expect(pub[0]).toBe(4);

    const header = await vapidHeader(a, "https://fcm.googleapis.com/fcm/send/abc", Date.UTC(2026, 11, 3));
    const [, jwt, key] = /^vapid t=([^,]+), k=(.+)$/.exec(header) ?? [];
    expect(key).toBe(a.publicKey);
    const [head, claims, sig] = jwt!.split(".");
    expect(JSON.parse(new TextDecoder().decode(fromB64u(claims!)))).toMatchObject({ aud: "https://fcm.googleapis.com", sub: "mailto:info@byggliggaren.com" });
    const verifyKey = await crypto.subtle.importKey("raw", pub, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    expect(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, verifyKey, fromB64u(sig!), enc.encode(`${head}.${claims}`))).toBe(true);
  });
});
