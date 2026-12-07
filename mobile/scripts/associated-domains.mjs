// Slår på "Associated Domains" för appens ID hos Apple om det inte redan är på.
// Behövs för att länkar till byggliggaren.com ska kunna öppna appen. Körs av byggflödet med samma nyckel som uppladdningen.
import { createPrivateKey, sign } from "node:crypto";
import { readFileSync } from "node:fs";

const { KEY_ID, ISSUER, KEY_PATH } = process.env;
const BUNDLE_ID = process.env.BUNDLE_ID || "com.byggliggaren.app";
if (!KEY_ID || !ISSUER || !KEY_PATH) {
  console.error("Nyckeluppgifter saknas (KEY_ID, ISSUER, KEY_PATH).");
  process.exit(1);
}

const b64 = (value) => Buffer.from(value).toString("base64url");

function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: "ES256", kid: KEY_ID, typ: "JWT" }));
  const body = b64(JSON.stringify({ iss: ISSUER, iat: now, exp: now + 600, aud: "appstoreconnect-v1" }));
  const signature = sign("sha256", Buffer.from(`${head}.${body}`), {
    key: createPrivateKey(readFileSync(KEY_PATH, "utf8")),
    dsaEncoding: "ieee-p1363",
  });
  return `${head}.${body}.${signature.toString("base64url")}`;
}

async function api(path, init = {}) {
  const response = await fetch(`https://api.appstoreconnect.apple.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json", ...(init.headers || {}) },
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Apple svarade ${response.status} på ${path}: ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : {};
}

const ids = await api(`/v1/bundleIds?filter[identifier]=${encodeURIComponent(BUNDLE_ID)}&limit=200`);
const bundle = (ids.data || []).find((item) => item.attributes?.identifier === BUNDLE_ID);
if (!bundle) throw new Error(`Hittar inte appens ID ${BUNDLE_ID} hos Apple.`);

const capabilities = await api(`/v1/bundleIds/${bundle.id}/bundleIdCapabilities?limit=200`);
if ((capabilities.data || []).some((item) => item.attributes?.capabilityType === "ASSOCIATED_DOMAINS")) {
  console.log("Associated Domains är redan påslaget.");
} else {
  await api("/v1/bundleIdCapabilities", {
    method: "POST",
    body: JSON.stringify({
      data: {
        type: "bundleIdCapabilities",
        attributes: { capabilityType: "ASSOCIATED_DOMAINS", settings: [] },
        relationships: { bundleId: { data: { type: "bundleIds", id: bundle.id } } },
      },
    }),
  });
  console.log("Associated Domains påslaget.");
}
