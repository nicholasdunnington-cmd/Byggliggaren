/** Browser-safe: bygger ett vanligt e-postmeddelande (text + HTML) i det format en e-postserver tar emot. */

const utf8 = new TextEncoder();
function base64(bytes: Uint8Array) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const wrap76 = (b64: string) => b64.replace(/(.{76})/g, "$1\r\n").replace(/\r\n$/, "");
/** Radbrytningar och andra styrtecken får aldrig hamna i en rubrikrad (skydd mot inskjutna rubriker). */
const oneLine = (v: string) => v.replace(/[\r\n\t\0]+/g, " ").trim();

/** Rubriker med å, ä, ö kodas enligt RFC 2047, uppdelade så att ingen rad blir för lång. */
export function encodeHeaderWord(value: string): string {
  const v = oneLine(value);
  if (/^[\x20-\x7e]*$/.test(v)) return v;
  const words: string[] = [];
  let chunk = "";
  for (const ch of v) {
    if (utf8.encode(chunk + ch).length > 39) { words.push(chunk); chunk = ""; }
    chunk += ch;
  }
  if (chunk) words.push(chunk);
  return words.map((w) => `=?UTF-8?B?${base64(utf8.encode(w))}?=`).join("\r\n ");
}

export type MimeInput = {
  fromName: string; fromEmail: string; to: string; subject: string; text: string; html: string;
  messageId: string; date: Date; boundary: string;
};

/** ASCII-namn är quoted-string; UTF-8-namn använder RFC 2047 utan yttre citattecken. */
export function encodeDisplayName(value: string): string {
  const name = oneLine(value);
  if (!/^[\x20-\x7e]*$/.test(name)) return encodeHeaderWord(name);
  return `"${name.replace(/[\\"]/g, "\\$&")}"`;
}

export function buildMimeMessage(m: MimeInput): string {
  const crlf = (s: string) => s.replace(/\r\n?/g, "\n").replace(/\n/g, "\r\n");
  const part = (type: string, body: string) => [
    `--${m.boundary}`, `Content-Type: ${type}; charset=UTF-8`, "Content-Transfer-Encoding: base64", "", wrap76(base64(utf8.encode(crlf(body)))),
  ];
  const from = oneLine(m.fromEmail);
  return [
    `From: ${encodeDisplayName(m.fromName)} <${from}>`,
    `To: <${oneLine(m.to)}>`,
    `Subject: ${encodeHeaderWord(m.subject)}`,
    `Date: ${m.date.toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: <${oneLine(m.messageId)}>`,
    // Ger mottagarens mejlprogram en egen "avregistrera"-knapp som svarar till avsändaren.
    `List-Unsubscribe: <mailto:${from}?subject=Nej%20tack>`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${m.boundary}"`,
    "",
    ...part("text/plain", m.text),
    ...part("text/html", m.html),
    `--${m.boundary}--`,
    "",
  ].join("\r\n");
}

/** En rad som börjar med punkt dubbleras, annars tolkar servern den som meddelandets slut. */
export const dotStuff = (raw: string) => raw.replace(/^\./gm, "..");
