/** Browser-safe rules for finding a housing cooperative (bostadsrättsförening) by name for the ROT details. */
import { z } from "zod";
import { toPeOrgNr } from "@/lib/company-registry";

export type EkBrfSuggestion = { name: string; city: string; orgNr: string };

export const ekBrfSearchInput = z.object({ query: z.string().trim().min(3).max(80), near: z.string().trim().max(200).optional() });

/** SCB's legal form code for bostadsrättsföreningar. */
const BRF_LEGAL_FORM = "53";
/** The register only matches from the start of a name, so the typed name is tried behind the usual opening words. */
const NAME_OPENINGS = ["Bostadsrättsföreningen", "HSB Bostadsrättsförening", "Riksbyggen Bostadsrättsförening", "Brf", "Bostadsrättsförening"] as const;
const OPENING = /^(?:(?:hsb(?::s)?|riksbyggens?)\s+)?(?:(?:brf|bostadsrättsföreningen|bostadsrättsförening)(?:\s+|$))?/i;

/** Digits, spaces and hyphens only: the person is typing the number, not a name. */
export const looksLikeOrgNr = (value: string) => /^[\d\s-]*\d[\d\s-]*$/.test(value);

/** Register names to try for what the craftsman typed; empty until the cooperative's own name has two characters. */
export function brfSearchNames(query: string): string[] {
  const own = query.trim().replace(/\s+/g, " ").replace(OPENING, "").trim();
  return own.length < 2 ? [] : NAME_OPENINGS.map(opening => `${opening} ${own}`);
}

/** Short, readable name: "BOSTADSRÄTTSFÖRENINGEN VALFISKEN 2" becomes "Brf Valfisken 2". */
export function brfDisplayName(registered: string): string {
  const clean = registered.trim().replace(/\s+/g, " ");
  const cased = clean === clean.toLocaleUpperCase("sv-SE")
    ? clean.toLocaleLowerCase("sv-SE").replace(/(^|[\s\-/])(\p{L})/gu, (_, before: string, letter: string) => before + letter.toLocaleUpperCase("sv-SE")).replace(/\s(I|På|Vid|Och|Nr)(?=\s)/g, match => match.toLocaleLowerCase("sv-SE"))
    : clean;
  return cased.replace(/^Hsb(:s)?(?=\s)/i, (_, s?: string) => `HSB${s ?? ""}`).replace(/Bostadsrättsförening(en)?(?=\s)/i, "Brf").slice(0, 120);
}

/** Only registered housing cooperatives, those in the job's town first; never more than six. */
export function ekBrfSuggestions(payloads: unknown[], near = ""): EkBrfSuggestion[] {
  const town = near.toLocaleLowerCase("sv-SE");
  const seen = new Set<string>();
  const found: (EkBrfSuggestion & { local: boolean })[] = [];
  for (const payload of payloads) {
    if (!payload || typeof payload !== "object" || !("jes" in payload) || !Array.isArray(payload.jes)) continue;
    for (const row of payload.jes as unknown[]) {
      if (!row || typeof row !== "object") continue;
      const r = row as Record<string, unknown>;
      if (String(r["jurform"] ?? "") !== BRF_LEGAL_FORM) continue;
      const pe = toPeOrgNr(typeof r["orgNr"] === "string" ? r["orgNr"] : typeof r["peOrgNr"] === "string" ? r["peOrgNr"] : "");
      const name = typeof r["namn"] === "string" ? r["namn"].trim() : "";
      if (!pe?.startsWith("16") || !name || seen.has(pe)) continue;
      seen.add(pe);
      const post = r["postAdress"];
      const city = post && typeof post === "object" && typeof (post as Record<string, unknown>)["postOrt"] === "string" ? String((post as Record<string, unknown>)["postOrt"]).trim() : "";
      const ten = pe.slice(-10);
      found.push({ name: brfDisplayName(name), city: brfDisplayName(city), orgNr: `${ten.slice(0, 6)}-${ten.slice(6)}`, local: city.length > 1 && town.includes(city.toLocaleLowerCase("sv-SE")) });
    }
  }
  return found
    .sort((a, b) => Number(b.local) - Number(a.local) || a.name.localeCompare(b.name, "sv-SE", { numeric: true }) || a.orgNr.localeCompare(b.orgNr))
    .slice(0, 6).map(({ local: _local, ...hit }) => hit);
}
