// Browser-safe parser for text read from an ID card photo.
export type IdScanResult = { name: string; personalNumber: string };

const STOP = /\b(sverige|sweden|kingdom|identitets|identity|kort|card|legitimation|körkort|driving|licence|license|pass|passport|giltig|valid|utfärd|issued|nummer|number|född|birth|datum|date|nationalitet|nationality|kön|sex|längd|height|underskrift|signature|personnummer|förnamn|efternamn|namn|surname|given|name|företag|company|org)\b/i;

function luhnOk(ten: string): boolean {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    let d = Number(ten[i]) * (i % 2 === 0 ? 2 : 1);
    if (d > 9) d -= 9;
    sum += d;
  }
  return sum % 10 === 0;
}

export function parsePersonalNumber(text: string): string {
  const cleaned = text.replace(/[Oo]/g, (m, i, s) => (/\d/.test(s[i - 1] ?? "") || /\d/.test(s[i + 1] ?? "") ? "0" : m));
  const re = /(?<!\d)((?:19|20)?\d{6})\s?[-+]?\s?(\d{4})(?!\d)/g;
  let fallback = "";
  for (const m of cleaned.matchAll(re)) {
    const date = m[1];
    const last = m[2];
    const short = date.length === 8 ? date.slice(2) : date;
    const mm = Number(short.slice(2, 4));
    const dd = Number(short.slice(4, 6));
    if (mm < 1 || mm > 12 || dd < 1 || dd > 91) continue;
    let full = date;
    if (date.length === 6) {
      const yy = Number(date.slice(0, 2));
      const nowYY = new Date().getFullYear() % 100;
      full = (yy > nowYY ? "19" : "20") + date;
    }
    const formatted = `${full}-${last}`;
    if (luhnOk(short + last)) return formatted;
    if (!fallback) fallback = formatted;
  }
  return fallback;
}

export function parseName(text: string): string {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  // Labelled fields first: "Efternamn" / "Förnamn" followed by value on same or next line.
  const pick = (label: RegExp) => {
    for (let i = 0; i < lines.length; i++) {
      if (label.test(lines[i])) {
        const same = lines[i].replace(label, "").replace(/^[\s:./-]+/, "").trim();
        if (/^[\p{L}\s'-]{2,}$/u.test(same)) return same;
        const next = lines[i + 1];
        if (next && /^[\p{L}\s'-]{2,}$/u.test(next) && !STOP.test(next)) return next;
      }
    }
    return "";
  };
  const last = pick(/^(efternamn|surname)\b/i);
  const first = pick(/^(förnamn|given names?)\b/i);
  if (first || last) return titleCase([first, last].filter(Boolean).join(" "));

  const candidates = lines.filter((l) => /^[\p{L}][\p{L}\s'-]{1,39}$/u.test(l) && !STOP.test(l) && /\p{L}{2,}/u.test(l));
  return titleCase(candidates.slice(0, 2).join(" "));
}

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^|[\s-])(\p{L})/gu, (_m, p, c) => p + c.toUpperCase());
}

export function parseIdText(text: string): IdScanResult {
  return { name: parseName(text), personalNumber: parsePersonalNumber(text) };
}
