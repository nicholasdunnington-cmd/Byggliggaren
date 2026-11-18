// Bygglovsleads: bygglov.se + kommunernas anslagstavlor → byggherre via Google (Apify) → kontakt via SCB. Endast server.
import {
  classifyPermit, isJuridiskPerson, isLargeContractor, kommunerInLan, lanOf, maxQueriesWithin, normalizeOrgNr,
  permitCutoff, PERMIT_KOMMUNER, PERMIT_MAX_BUDGET_USD, sameCompany, type PermitKommun,
} from "@/lib/permit-leads";
import { niceCase } from "@/lib/scb-restaurants";
import { scbGet } from "@/lib/scb.server";
import { getDatasetItemsWithFields, getRun, GOOGLE_SEARCH_ACTOR, startActor } from "@/lib/apify.server";

const UA = "Mozilla/5.0 (compatible; ByggliggarenBot/1.0; +https://byggliggaren.com)";
const OWNER_CAP = 80;
const ORGNR_CAP = 60;
const DISCOVERY_PAGE_CAP = 30;
const SCB_BATCH = 12;
const BUDGET_REJECT = "Maxkostnaden nådd";
const t = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
const db = async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin as any;
const byCode = (code: string) => PERMIT_KOMMUNER.find((k) => k.code === code);
/** Samma ärende från bygglov.se och kommunens anslagstavla får samma nyckel via diarienumret. */
const permitKey = (code: string, caseNr: string | null, fallback: string) =>
  caseNr ? `case:${code}:${caseNr.toLowerCase().replace(/\s+/g, "")}` : fallback;

// ---------------- bygglov.se ----------------
const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
type BlItem = { title: string; href: string; fastighet: string; published: string | null; decided: string | null; caseNr: string | null; badges: string[] };

export function parseBygglovSe(html: string): BlItem[] {
  const out: BlItem[] = [];
  for (const a of html.match(/<article[\s\S]*?<\/article>/g) ?? []) {
    const m = a.match(/title="([^"]*)" href="(\/bygglov\/[^"]+)"/);
    if (!m) continue;
    const place = decode(a.match(/<p class="text-sm text-outline">([^<]*)<\/p>/)?.[1] ?? "");
    const dl = Object.fromEntries([...a.matchAll(/<dt>([^<]*):<\/dt><dd>([^<]*)<\/dd>/g)].map((x) => [x[1], decode(x[2])]));
    const badges = [...a.matchAll(/trim-both_cap_alphabetic\]">([^<]*)<\/span>/g)].map((x) => decode(x[1]));
    out.push({
      title: decode(m[1]), href: m[2], fastighet: place.split(",")[0].trim(),
      published: t(dl["Publicerad"]), decided: t(dl["Beslutad"]), caseNr: t(dl["Diarienr"]), badges,
    });
  }
  return out;
}

async function fetchText(url: string, timeoutMs = 12000) {
  const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "text/html" }, signal: AbortSignal.timeout(timeoutMs), redirect: "follow" });
  if (!res.ok) throw new Error(`${res.status}`);
  return (await res.text()).slice(0, 1_500_000);
}

async function fetchBygglovSe(k: PermitKommun, cutoff: string) {
  const items: BlItem[] = [];
  const fresh = permitCutoff(21);
  let covered = false;
  for (let n = 1; n <= 6; n++) {
    let html = "";
    try { html = await fetchText(`https://bygglov.se/bygglov/${k.slug}?beslut=beviljat&sida=${n}`); } catch { break; }
    const page = parseBygglovSe(html);
    if (n === 1) covered = page.some((i) => (i.published ?? "") >= fresh || (i.decided ?? "") >= fresh);
    items.push(...page);
    if (!page.length || page.every((i) => (i.decided ?? i.published ?? "") < cutoff)) break;
  }
  return { items, covered };
}

// ---------------- AI ----------------
const AI_RESPONSES_URL = "https://ai.gateway.lovable.dev/v1/responses";
/** Strikt JSON-svar från AI (Responses API, strömmat). Schemat måste ha alla fält som required och additionalProperties: false. */
async function aiTool<T>(system: string, user: string, name: string, schema: object): Promise<T> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) throw new Error("AI är inte konfigurerat");
  const res = await fetch(AI_RESPONSES_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Lovable-API-Key": key, "X-Lovable-AIG-SDK": "fetch" },
    body: JSON.stringify({
      model: "openai/gpt-6-astra",
      instructions: `${system} Svara som json.`,
      input: user,
      stream: true,
      store: false,
      reasoning: { effort: "low", summary: "auto" },
      text: { format: { type: "json_schema", name, strict: true, schema } },
    }),
  });
  if (res.status === 402) throw new Error("AI-krediterna är slut – fyll på i Lovable.");
  if (res.status === 429) throw new Error("För många AI-förfrågningar just nu, försök igen om en stund.");
  if (!res.ok || !res.body) {
    const body = await res.text().catch(() => "");
    console.error("permit AI error", res.status, body.slice(0, 500));
    throw new Error(`AI-fel ${res.status}: ${body.slice(0, 200)}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  let done = "";
  for (;;) {
    const { done: end, value } = await reader.read();
    if (end) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const evt = JSON.parse(payload) as { type?: string; delta?: string; response?: { output_text?: string } };
        if (evt.type === "response.output_text.delta" && typeof evt.delta === "string") text += evt.delta;
        else if (evt.type === "response.completed" && evt.response?.output_text) done = evt.response.output_text;
      } catch { /* ofullständigt event */ }
    }
  }
  try { return JSON.parse(text || done) as T; } catch {
    console.error("permit AI: kunde inte tolka svaret", (text || done).slice(0, 300));
    throw new Error("AI-svaret gick inte att tolka");
  }
}
const nullableStr = { type: ["string", "null"] };

// ---------------- Körningar ----------------
type Run = {
  id: string; lan: string; kommuner: string[]; uncovered: string[]; days: number; budget_usd: number; spent_usd: number;
  status: string; apify_run_id: string | null; apify_terms: Record<string, string[]> | null; note: string | null; updated_at: string;
};
type SerpItem = { searchQuery?: { term?: string }; organicResults?: Array<{ title?: string; url?: string; description?: string; date?: string }>; aiOverview?: { content?: string } };

export async function createRun(opts: { lan: string; days: number; budgetUsd: number; userId: string }) {
  const kommuner = kommunerInLan(opts.lan as any).map((k) => k.code);
  if (!kommuner.length) throw new Error("Okänt län");
  const budget = Math.min(PERMIT_MAX_BUDGET_USD, Math.max(0.5, opts.budgetUsd));
  const d = await db();
  const { data, error } = await d.from("building_permit_runs").insert({
    lan: opts.lan, kommuner, days: opts.days, budget_usd: budget, created_by: opts.userId,
  }).select("id, kommuner").single();
  if (error) throw new Error(error.message);
  return data as { id: string; kommuner: string[] };
}

async function loadRun(d: any, id: string): Promise<Run> {
  const { data, error } = await d.from("building_permit_runs").select("*").eq("id", id).single();
  if (error || !data) throw new Error("Körningen hittades inte");
  return { ...data, budget_usd: Number(data.budget_usd), spent_usd: Number(data.spent_usd) } as Run;
}
const patchRun = (d: any, id: string, patch: Record<string, unknown>) =>
  d.from("building_permit_runs").update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id);

/** Läser en kommuns beviljade bygglov från bygglov.se och sparar de relevanta. */
export async function collectKommun(runId: string, code: string) {
  const d = await db();
  const run = await loadRun(d, runId);
  if (run.status !== "collecting" || !run.kommuner.includes(code)) throw new Error("Kommunen ingår inte i körningen");
  const k = byCode(code)!;
  const cutoff = permitCutoff(run.days);
  const { items, covered } = await fetchBygglovSe(k, cutoff);
  if (!covered) {
    await patchRun(d, runId, { uncovered: [...new Set([...run.uncovered, code])] });
    return { kommun: k.name, covered, relevant: 0, added: 0 };
  }
  const rows = items
    .filter((i) => (i.decided ?? i.published ?? "") >= cutoff)
    .filter((i) => !i.badges.some((b) => /prövning|avslag|avvis|återkall|avskriv/i.test(b)))
    .map((i) => ({ i, category: classifyPermit(i.title) }))
    .filter((x) => x.category && x.i.fastighet)
    .map(({ i, category }) => ({
      source_key: permitKey(code, i.caseNr, `bygglov.se:${i.href}`), source: "bygglov.se", run_id: runId, kommun_code: code, kommun: k.name, lan: lanOf(code),
      fastighet: i.fastighet, title: i.title, category, case_nr: i.caseNr, decision_date: i.decided, published_date: i.published,
      source_url: `https://bygglov.se${i.href}`,
    }));
  return { kommun: k.name, covered, relevant: rows.length, added: await savePermits(d, runId, rows) };
}

async function savePermits(d: any, runId: string, rows: any[]) {
  if (!rows.length) return 0;
  const { data, error } = await d.from("building_permits").upsert(rows, { onConflict: "source_key", ignoreDuplicates: true }).select("id");
  if (error) throw new Error(error.message);
  // Bygglov som tidigare stoppades av maxkostnaden får en ny chans i den här körningen.
  await d.from("building_permits").update({ run_id: runId, stage: "agare", reject_reason: null })
    .in("source_key", rows.map((r) => r.source_key)).eq("reject_reason", BUDGET_REJECT);
  return data?.length ?? 0;
}

const STAGES = ["discovery", "owners", "orgnr", "contact"] as const;
type Stage = (typeof STAGES)[number];
const STAGE_ROWS: Record<Exclude<Stage, "discovery">, string> = { owners: "agare", orgnr: "orgnr", contact: "kontakt" };
const STAGE_CAP: Record<Stage, number> = { discovery: 50, owners: OWNER_CAP * 2, orgnr: ORGNR_CAP, contact: ORGNR_CAP };
const normTerm = (q: string) => q.toLowerCase().replace(/["“”]/g, "").replace(/\s+/g, " ").trim();
/** Apify kan normalisera söksträngen; matcha därför mot en förenklad nyckel. */
function termIds(run: Run, term: string | undefined) {
  const terms = run.apify_terms ?? {};
  if (!term) return [];
  if (terms[term]) return terms[term];
  const n = normTerm(term);
  return Object.entries(terms).find(([k]) => normTerm(k) === n)?.[1] ?? [];
}

async function queriesFor(d: any, run: Run, stage: Stage, maxQ: number): Promise<{ queries: string[]; terms: Record<string, string[]>; dateRange?: string }> {
  const terms: Record<string, string[]> = {};
  const add = (q: string, id: string) => { (terms[q] ??= []).push(id); };
  if (stage === "discovery") {
    for (const code of run.uncovered.slice(0, maxQ)) {
      const k = byCode(code);
      if (k) add(`site:${k.domain} kungörelse bygglov (nybyggnad OR tillbyggnad OR "ändrad användning")`, code);
    }
    return { queries: Object.keys(terms), terms, dateRange: `d${run.days}` };
  }
  const { data } = await d.from("building_permits").select("id, fastighet, kommun, owner_name").eq("run_id", run.id).eq("stage", STAGE_ROWS[stage]).limit(400);
  const rows = (data ?? []) as Array<{ id: string; fastighet: string; kommun: string; owner_name: string | null }>;
  const skipped: string[] = [];
  for (const r of rows) {
    const qs = stage === "owners"
      // Två vinklar per fastighet: allmän träff och detaljplan/exploatör, där byggherren oftast namnges.
      ? [`"${niceCase(r.fastighet)}" ${r.kommun}`, `"${niceCase(r.fastighet)}" ${r.kommun} (byggherre OR exploatör OR fastighetsägare OR detaljplan)`]
      : stage === "orgnr" ? [`"${r.owner_name}" organisationsnummer`] : [`"${r.owner_name}" kontakt e-post`];
    if (qs.every((q) => terms[q]) || Object.keys(terms).length + qs.length <= maxQ) qs.forEach((q) => add(q, r.id));
    else skipped.push(r.id);
  }
  if (skipped.length) await d.from("building_permits").update({ stage: "bortvald", reject_reason: BUDGET_REJECT }).in("id", skipped);
  return { queries: Object.keys(terms), terms };
}

/** Startar nästa Google-steg som behövs; hoppar över steg utan sökningar eller utan budget. */
async function startNextStage(d: any, run: Run, from: Stage | null) {
  const start = from ? STAGES.indexOf(from) + 1 : 0;
  for (const stage of STAGES.slice(start)) {
    if (stage === "discovery" && !run.uncovered.length) continue;
    // Kontaktsökningen väntar tills alla SCB-uppslag är klara, eftersom det är de som saknar e-post som söks.
    if (stage === "contact" && from !== "contact" && run.status !== "scb_wait") {
      await patchRun(d, run.id, { status: "scb_wait", apify_run_id: null, apify_terms: null });
      return;
    }
    const remaining = run.budget_usd - run.spent_usd;
    const maxQ = maxQueriesWithin(remaining, stage === "discovery" ? run.uncovered.length : STAGE_CAP[stage]);
    const { queries, terms, dateRange } = await queriesFor(d, run, stage, maxQ);
    if (!queries.length) continue;
    const input: Record<string, unknown> = {
      queries: queries.join("\n"), resultsPerPage: 10, maxPagesPerQuery: 1, countryCode: "se", languageCode: "sv",
      mobileResults: false, saveHtml: false, saveHtmlToKeyValueStore: false, includeUnfilteredResults: false,
    };
    if (dateRange) input.quickDateRange = dateRange;
    const apifyRun = await startActor(GOOGLE_SEARCH_ACTOR, input, { maxTotalChargeUsd: Math.min(remaining, PERMIT_MAX_BUDGET_USD) });
    await patchRun(d, run.id, { status: stage, apify_run_id: apifyRun.id, apify_terms: terms });
    return;
  }
  // Kvarvarande kontaktsökningar som inte fick plats i budgeten.
  await d.from("building_permits").update({ stage: "bortvald", reject_reason: BUDGET_REJECT }).eq("run_id", run.id).in("stage", ["agare", "orgnr", "kontakt"]);
  await patchRun(d, run.id, { status: "finishing", apify_run_id: null, apify_terms: null });
}

async function importDiscovery(d: any, run: Run, items: SerpItem[]) {
  const pages: Array<{ code: string; url: string; snippet: string }> = [];
  for (const it of items) {
    const code = termIds(run, it.searchQuery?.term)[0];
    const k = code ? byCode(code) : null;
    if (!k) continue;
    for (const r of it.organicResults ?? []) {
      try { if (!new URL(r.url ?? "").hostname.endsWith(k.domain)) continue; } catch { continue; }
      // Bara anslag/kungörelser – inte kommunens allmänna informationssidor om bygglov.
      if (!/kung[oö]relse|anslag/i.test(`${r.url} ${r.title ?? ""}`)) continue;
      if (!pages.some((p) => p.url === r.url)) pages.push({ code: k.code, url: r.url!, snippet: `${r.title ?? ""} – ${r.description ?? ""}` });
    }
  }
  const texts: Array<{ code: string; url: string; text: string }> = [];
  for (const p of pages.slice(0, DISCOVERY_PAGE_CAP)) {
    let text = p.snippet;
    try {
      const plain = (await fetchText(p.url, 10000)).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<nav[\s\S]*?<\/nav>|<header[\s\S]*?<\/header>|<footer[\s\S]*?<\/footer>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
      let i = plain.search(/beslut om bygglov|kungörelse/i);
      if (i < 0) i = plain.search(/nybyggnad|tillbyggnad/i);
      const from = Math.max(0, i - 300);
      text = `${p.snippet}\n${plain.slice(from, from + 6000)}`;
    } catch { /* använd utdraget */ }
    texts.push({ code: p.code, url: p.url, text });
  }
  const cutoff = permitCutoff(run.days);
  const rows: any[] = [];
  for (let i = 0; i < texts.length; i += 5) {
    const chunk = texts.slice(i, i + 5);
    const out = await aiTool<{ permits: Array<{ page: number; fastighet: string; atgard: string; beslutsdatum: string | null; diarienummer: string | null; beviljat: boolean; sokande: string | null }> }>(
      "Du läser svenska kommuners kungörelser om bygglov. Plocka ut varje enskilt bygglovsbeslut i texten: page = sidans nummer, fastighet = fastighetsbeteckning (t.ex. KÅBO 95:1), atgard = vad lovet gäller (t.ex. Nybyggnad av flerbostadshus), beslutsdatum som YYYY-MM-DD eller null, beviljat = true bara för beviljade lov. Hitta aldrig på uppgifter. sokande anges bara om texten uttryckligen namnger ett företag eller en organisation som sökande/byggherre, aldrig en privatperson.",
      chunk.map((c, j) => `### Sida ${j}: ${c.url}\n${c.text}`).join("\n\n"),
      "permits",
      { type: "object", additionalProperties: false, properties: { permits: { type: "array", items: { type: "object", additionalProperties: false, properties: {
        page: { type: "integer" }, fastighet: { type: "string" }, atgard: { type: "string" },
        beslutsdatum: nullableStr, diarienummer: nullableStr, beviljat: { type: "boolean" }, sokande: nullableStr,
      }, required: ["page", "fastighet", "atgard", "beslutsdatum", "diarienummer", "beviljat", "sokande"] } } }, required: ["permits"] },
    );
    for (const p of out.permits ?? []) {
      const src = chunk[p.page];
      const category = classifyPermit(p.atgard);
      if (!src || !p.beviljat || !category || !t(p.fastighet)) continue;
      const date = /^\d{4}-\d{2}-\d{2}$/.test(p.beslutsdatum ?? "") ? p.beslutsdatum : null;
      if (date && date < cutoff) continue;
      const k = byCode(src.code)!;
      const owner = t(p.sokande) && src.text.includes(t(p.sokande)!) ? t(p.sokande) : null;
      const large = !!owner && isLargeContractor(owner);
      rows.push({
        source_key: permitKey(k.code, t(p.diarienummer), `kommun:${k.code}:${`${p.fastighet} ${p.atgard}`.toLowerCase()}`), source: "kommun", run_id: run.id,
        kommun_code: k.code, kommun: k.name, lan: lanOf(k.code), fastighet: p.fastighet.trim(), title: p.atgard.trim(), category,
        case_nr: t(p.diarienummer), decision_date: date, source_url: src.url,
        ...(owner ? { owner_name: owner, owner_evidence: "Namngiven sökande i kommunens kungörelse", stage: large ? "bortvald" : "orgnr", reject_reason: large ? "Stor entreprenör" : null } : {}),
      });
    }
  }
  const unique = [...new Map(rows.map((r) => [r.source_key, r])).values()];
  await savePermits(d, run.id, unique);
}

function serpText(it: SerpItem) {
  const org = (it.organicResults ?? []).slice(0, 8).map((r) => `- ${r.title ?? ""} | ${r.url ?? ""} | ${r.description ?? ""}`).join("\n");
  const ai = t(it.aiOverview?.content)?.slice(0, 1200);
  return `${org}${ai ? `\nGoogle-sammanfattning: ${ai}` : ""}`;
}
/** Org.nr godtas bara om det faktiskt står i sökresultaten – skydd mot påhittade nummer. */
function orgSeen(org: string | null, text: string) {
  if (!org) return null;
  const flat = text.replace(/[\s-]/g, "");
  return flat.includes(org) ? org : null;
}
const emailSeen = (email: string | null, text: string) => (email && text.toLowerCase().includes(email.toLowerCase()) ? email.toLowerCase() : null);

/** Samlar sökträffarna per bygglov (flera frågor kan gälla samma bygglov). */
function textsByPermit(run: Run, items: SerpItem[]) {
  const out = new Map<string, string[]>();
  for (const it of items) for (const id of termIds(run, it.searchQuery?.term)) out.set(id, [...(out.get(id) ?? []), serpText(it)]);
  return out;
}

async function importOwners(d: any, run: Run, items: SerpItem[]) {
  const ids = [...new Set(Object.values(run.apify_terms ?? {}).flat())];
  const { data } = await d.from("building_permits").select("id, fastighet, kommun, title").in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const permits = new Map<string, { id: string; fastighet: string; kommun: string; title: string }>((data ?? []).map((p: any) => [p.id, p]));
  const texts = textsByPermit(run, items);
  const cases = [...texts.entries()].filter(([id]) => permits.has(id)).map(([id, tx]) => ({ p: permits.get(id)!, text: tx.join("\n") }));
  const answered = new Set<string>();
  for (let i = 0; i < cases.length; i += 8) {
    const chunk = cases.slice(i, i + 8);
    const out = await aiTool<{ owners: Array<{ nr: number; owner_name: string | null; org_nr: string | null; website: string | null; evidence: string | null }> }>(
      [
        "Du identifierar byggherren eller fastighetsägaren för beviljade bygglov i Sverige utifrån Google-resultat. nr = ärendets nummer.",
        "Ange ett företag eller en organisation (aktiebolag, bostadsrättsförening, kommunalt bolag, stiftelse) bara när resultaten tydligt kopplar det till exakt den fastighetsbeteckningen i rätt kommun, t.ex. som exploatör, köpare, ägare eller byggherre.",
        "Ange bolagets fullständiga juridiska namn om det syns (t.ex. 'Allschakt Miljö Varberg AB').",
        "Privatpersoner och enskilda firmor ska aldrig anges – svara då null. Gissa aldrig; hellre null.",
        "org_nr bara om det står i resultaten för just det bolaget. website bara om bolagets egen webbplats syns. evidence: kort källa (domän och vad som stod).",
      ].join(" "),
      chunk.map((c, j) => `### nr ${j}: ${niceCase(c.p.fastighet)}, ${c.p.kommun} – ${c.p.title}\n${c.text}`).join("\n\n"),
      "owners",
      { type: "object", additionalProperties: false, properties: { owners: { type: "array", items: { type: "object", additionalProperties: false, properties: {
        nr: { type: "integer" }, owner_name: nullableStr, org_nr: nullableStr, website: nullableStr, evidence: nullableStr,
      }, required: ["nr", "owner_name", "org_nr", "website", "evidence"] } } }, required: ["owners"] },
    );
    for (const o of out.owners ?? []) {
      const c = chunk[o.nr];
      if (!c || answered.has(c.p.id)) continue;
      answered.add(c.p.id);
      const name = t(o.owner_name);
      const org = orgSeen(normalizeOrgNr(o.org_nr), c.text);
      const base = { owner_name: name, owner_evidence: t(o.evidence)?.slice(0, 300) ?? null, website: t(o.website) };
      if (!name) await setStage(d, c.p.id, "bortvald", "Byggherre hittades inte", base);
      else if (isLargeContractor(name)) await setStage(d, c.p.id, "bortvald", "Stor entreprenör", base);
      else if (org && !isJuridiskPerson(org)) await setStage(d, c.p.id, "bortvald", "Privatperson", base);
      else await setStage(d, c.p.id, org ? "scb" : "orgnr", null, { ...base, org_nr: org });
    }
  }
  const missing = ids.filter((id) => !answered.has(id));
  if (missing.length) await d.from("building_permits").update({ stage: "bortvald", reject_reason: "Byggherre hittades inte" }).in("id", missing).eq("stage", "agare");
}

async function importOrgNrs(d: any, run: Run, items: SerpItem[]) {
  const ids = [...new Set(Object.values(run.apify_terms ?? {}).flat())];
  const groups = items.map((it) => ({ term: it.searchQuery?.term ?? "", ids: termIds(run, it.searchQuery?.term), text: serpText(it) })).filter((x) => x.ids.length);
  const answered = new Set<string>();
  for (let i = 0; i < groups.length; i += 10) {
    const chunk = groups.slice(i, i + 10);
    const out = await aiTool<{ companies: Array<{ nr: number; org_nr: string | null; website: string | null }> }>(
      "Du hittar organisationsnummer för svenska bolag i Google-resultat. nr = sökningens nummer. Ange org_nr (format NNNNNN-NNNN) bara när resultaten tydligt visar numret för exakt det bolagsnamn som söktes, eller för bolaget som namnet uppenbart avser. Gissa aldrig. website: bolagets egen webbplats om den syns, annars null.",
      chunk.map((c, j) => `### nr ${j}: ${c.term}\n${c.text}`).join("\n\n"),
      "companies",
      { type: "object", additionalProperties: false, properties: { companies: { type: "array", items: { type: "object", additionalProperties: false, properties: {
        nr: { type: "integer" }, org_nr: nullableStr, website: nullableStr,
      }, required: ["nr", "org_nr", "website"] } } }, required: ["companies"] },
    );
    for (const c of out.companies ?? []) {
      const g = chunk[c.nr];
      if (!g) continue;
      const org = orgSeen(normalizeOrgNr(c.org_nr), g.text);
      for (const id of g.ids) {
        if (answered.has(id)) continue;
        answered.add(id);
        if (!org) await setStage(d, id, "bortvald", "Org.nr hittades inte", {});
        else if (!isJuridiskPerson(org)) await setStage(d, id, "bortvald", "Privatperson", {});
        else await setStage(d, id, "scb", null, { org_nr: org, ...(t(c.website) ? { website: t(c.website) } : {}) });
      }
    }
  }
  const missing = ids.filter((id) => !answered.has(id));
  if (missing.length) await d.from("building_permits").update({ stage: "bortvald", reject_reason: "Org.nr hittades inte" }).in("id", missing).eq("stage", "orgnr");
}

/** Kontaktsökning för bolag där SCB saknar e-post: officiell e-post i träffarna eller bolagets webbplats. */
async function importContacts(d: any, run: Run, items: SerpItem[]) {
  const ids = [...new Set(Object.values(run.apify_terms ?? {}).flat())];
  const groups = items.map((it) => ({ term: it.searchQuery?.term ?? "", ids: termIds(run, it.searchQuery?.term), text: serpText(it) })).filter((x) => x.ids.length);
  const answered = new Set<string>();
  for (let i = 0; i < groups.length; i += 10) {
    const chunk = groups.slice(i, i + 10);
    const out = await aiTool<{ contacts: Array<{ nr: number; email: string | null; website: string | null }> }>(
      "Du hittar kontaktuppgifter till svenska bolag i Google-resultat. nr = sökningens nummer. email: bara en allmän företagsadress (t.ex. info@, kontakt@) som står ordagrant i resultaten och hör till just det bolaget eller dess moderbolag, aldrig en privatpersons adress. website: bolagets eller moderbolagets egen webbplats om den syns. Gissa aldrig.",
      chunk.map((c, j) => `### nr ${j}: ${c.term}\n${c.text}`).join("\n\n"),
      "contacts",
      { type: "object", additionalProperties: false, properties: { contacts: { type: "array", items: { type: "object", additionalProperties: false, properties: {
        nr: { type: "integer" }, email: nullableStr, website: nullableStr,
      }, required: ["nr", "email", "website"] } } }, required: ["contacts"] },
    );
    for (const c of out.contacts ?? []) {
      const g = chunk[c.nr];
      if (!g) continue;
      const email = emailSeen(t(c.email), g.text);
      for (const id of g.ids) {
        if (answered.has(id)) continue;
        answered.add(id);
        if (email) await setStage(d, id, "klar", null, { email, contact_source: "Google" });
        else if (t(c.website)) await setStage(d, id, "webb", null, { website: t(c.website) });
        else await setStage(d, id, "bortvald", "Ingen e-post", {});
      }
    }
  }
  const missing = ids.filter((id) => !answered.has(id));
  if (missing.length) await d.from("building_permits").update({ stage: "bortvald", reject_reason: "Ingen e-post" }).in("id", missing).eq("stage", "kontakt");
}

const setStage = (d: any, id: string, stage: string, reason: string | null, patch: Record<string, unknown>) =>
  d.from("building_permits").update({ ...patch, stage, reject_reason: reason }).eq("id", id);
const siteUrl = (w: string) => (/^https?:/.test(w) ? w : `https://${w}`);

/** Slår upp bolaget i SCB: verksamt, inte privatperson, inte stort, utan reklamspärr. Saknas e-post går raden vidare till kontaktsökning. */
async function processScbBatch(d: any, runId: string) {
  const { extractContactFromSite } = await import("@/lib/company-leads.server");
  const { data } = await d.from("building_permits").select("id, owner_name, org_nr, website").eq("run_id", runId).eq("stage", "scb").limit(SCB_BATCH);
  for (const r of (data ?? []) as Array<{ id: string; owner_name: string | null; org_nr: string; website: string | null }>) {
    const org = normalizeOrgNr(r.org_nr);
    if (!org || !isJuridiskPerson(org)) { await setStage(d, r.id, "bortvald", "Privatperson", {}); continue; }
    let je: any;
    try { je = await scbGet(`/juridiskaenheter/16${org}/full`); } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (/svarade 4\d\d/.test(msg)) { await setStage(d, r.id, "bortvald", "Finns inte i SCB", {}); continue; }
      throw e;
    }
    const name = t(je?.namn);
    const size = Number(je?.anstKl) || null;
    const patch: Record<string, unknown> = { org_nr: org, employees_class: size };
    if (String(je?.ftgStat) !== "1") { await setStage(d, r.id, "bortvald", "Bolaget är inte verksamt", patch); continue; }
    if (r.owner_name && !sameCompany(name, r.owner_name)) { await setStage(d, r.id, "bortvald", "Org.nr matchar inte bolaget", patch); continue; }
    if (isLargeContractor(name, size)) { await setStage(d, r.id, "bortvald", "Stor entreprenör", patch); continue; }
    if (je?.reklamSparrTyp === 2) { await setStage(d, r.id, "bortvald", "Reklamspärr", patch); continue; }
    const emailBlocked = je?.epostSparrTyp === 2;
    let email = emailBlocked ? null : t(je?.epost);
    const phone = je?.telefonSparrTyp === 2 ? null : t(je?.tel);
    let contactSource = email ? "SCB" : null;
    if (!email && !emailBlocked && r.website) {
      try { const c = await extractContactFromSite(siteUrl(r.website)); email = c.email; if (email) contactSource = "Bolagets webbplats"; } catch { /* ingen kontakt */ }
    }
    Object.assign(patch, { owner_name: niceCase(name) || r.owner_name, email: email?.toLowerCase() ?? null, phone, contact_source: contactSource });
    if (email) await setStage(d, r.id, "klar", null, patch);
    else if (emailBlocked) await setStage(d, r.id, "bortvald", "E-postspärr", patch);
    else await setStage(d, r.id, "kontakt", null, patch);
  }
  // Webbplatser från kontaktsökningen: hämta e-post från kontaktsidan.
  const { data: web } = await d.from("building_permits").select("id, website").eq("run_id", runId).eq("stage", "webb").limit(5);
  for (const r of (web ?? []) as Array<{ id: string; website: string }>) {
    let email: string | null = null;
    try { email = (await extractContactFromSite(siteUrl(r.website))).email; } catch { /* ingen kontakt */ }
    if (email) await setStage(d, r.id, "klar", null, { email: email.toLowerCase(), contact_source: "Bolagets webbplats" });
    else await setStage(d, r.id, "bortvald", "Ingen e-post", {});
  }
  const { count } = await d.from("building_permits").select("id", { count: "exact", head: true }).eq("run_id", runId).in("stage", ["scb", "webb"]);
  return count ?? 0;
}

export async function runSummary(d: any, runId: string) {
  const run = await loadRun(d, runId);
  const { data } = await d.from("building_permits").select("stage, reject_reason").eq("run_id", runId).limit(2000);
  const rows = (data ?? []) as Array<{ stage: string; reject_reason: string | null }>;
  const rejected: Record<string, number> = {};
  for (const r of rows) if (r.stage === "bortvald") rejected[r.reject_reason ?? "Övrigt"] = (rejected[r.reject_reason ?? "Övrigt"] ?? 0) + 1;
  return {
    id: run.id, status: run.status, spentUsd: run.spent_usd, budgetUsd: run.budget_usd, note: run.note,
    uncovered: run.uncovered.map((c) => byCode(c)?.name ?? c),
    found: rows.length, qualified: rows.filter((r) => r.stage === "klar").length,
    pending: rows.filter((r) => !["klar", "bortvald"].includes(r.stage)).length, rejected,
  };
}

const IMPORTERS: Record<Stage, (d: any, run: Run, items: SerpItem[]) => Promise<void>> = {
  discovery: importDiscovery, owners: importOwners, orgnr: importOrgNrs, contact: importContacts,
};

/** Driver körningen ett steg framåt. Anropas av adminsidan med några sekunders mellanrum tills status är done. */
export async function advanceRun(runId: string) {
  const d = await db();
  let run = await loadRun(d, runId);
  if (run.status === "done" || run.status === "failed") return runSummary(d, runId);
  try {
    // Fastnad import (t.ex. avbruten förfrågan) får göras om efter fem minuter; importen tål upprepning.
    if (/_import$|^starting$|_claimed$/.test(run.status) && Date.now() - new Date(run.updated_at).getTime() > 5 * 60000) {
      await patchRun(d, runId, { status: run.status === "starting" ? "collecting" : run.status.replace(/_import$|_claimed$/, "") });
      run = await loadRun(d, runId);
    }
    const scbLeft = await processScbBatch(d, runId);
    if (run.status === "collecting") {
      const { data: claimed } = await d.from("building_permit_runs").update({ status: "starting", updated_at: new Date().toISOString() })
        .eq("id", runId).eq("status", "collecting").select("id");
      if (claimed?.length) await startNextStage(d, { ...run, status: "starting" }, null);
    } else if (run.status === "scb_wait" && scbLeft === 0) {
      const { data: claimed } = await d.from("building_permit_runs").update({ status: "scb_wait_claimed", updated_at: new Date().toISOString() })
        .eq("id", runId).eq("status", "scb_wait").select("id");
      if (claimed?.length) await startNextStage(d, { ...run, status: "scb_wait" }, "orgnr");
    } else if ((STAGES as readonly string[]).includes(run.status) && run.apify_run_id) {
      const ap = await getRun(run.apify_run_id);
      if (["READY", "RUNNING"].includes(ap.status)) return runSummary(d, runId);
      const { data: claimed } = await d.from("building_permit_runs").update({ status: `${run.status}_import`, updated_at: new Date().toISOString() })
        .eq("id", runId).eq("status", run.status).select("id");
      if (!claimed?.length) return runSummary(d, runId);
      const stage = run.status as Stage;
      run.spent_usd += Number(ap.usageTotalUsd ?? 0);
      await patchRun(d, runId, { spent_usd: run.spent_usd });
      const items = ap.defaultDatasetId && ["SUCCEEDED", "TIMED-OUT", "ABORTED"].includes(ap.status)
        ? await getDatasetItemsWithFields<SerpItem>(ap.defaultDatasetId, "searchQuery,organicResults,aiOverview", 500) : [];
      if (ap.status !== "SUCCEEDED") await patchRun(d, runId, { note: `Google-sökningen avbröts (${ap.status}) – resultaten som hann hämtas användes.` });
      await IMPORTERS[stage](d, run, items);
      await startNextStage(d, { ...run, status: `${stage}_import` }, stage);
    } else if (run.status === "finishing" && scbLeft === 0) {
      const s = await runSummary(d, runId);
      await patchRun(d, runId, { status: "done", finished_at: new Date().toISOString(), found_count: s.found, qualified_count: s.qualified });
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Okänt fel";
    console.error("permit run advance failed", runId, msg);
    await patchRun(d, runId, { error: msg.slice(0, 500) });
    throw e;
  }
  return runSummary(d, runId);
}

export async function failRun(runId: string, reason: string) {
  const d = await db();
  await patchRun(d, runId, { status: "failed", error: reason, finished_at: new Date().toISOString() });
}
