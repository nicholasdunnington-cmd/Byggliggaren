// Server-only helpers: hittar företag via AI-sökning och plockar publika
// e-postadresser från företagens egna webbplatser.

export interface LeadSearchFilters {
  industry: string;
  location: string;
  size: string;
  limit: number;
}

export interface CandidateCompany {
  company_name: string;
  website: string;
  city: string | null;
  size_hint: string | null;
}

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/responses";

const CANDIDATE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    companies: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          company_name: { type: "string" },
          website: { type: "string" },
          city: { type: ["string", "null"] },
          size_hint: { type: ["string", "null"] },
        },
        required: ["company_name", "website", "city", "size_hint"],
      },
    },
  },
  required: ["companies"],
} as const;

/** Frågar AI om kandidatföretag (namn + webbplats) utifrån filtren. */
export async function findCandidateCompanies(
  filters: LeadSearchFilters,
): Promise<Array<CandidateCompany>> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("AI är inte konfigurerat.");

  const prompt = [
    `Lista upp till ${filters.limit} verkliga svenska företag inom "${filters.industry}".`,
    filters.location ? `Geografiskt område: ${filters.location}.` : "Geografiskt område: hela Sverige, gärna spridning mellan orter.",
    filters.size ? `Företagsstorlek: ${filters.size}.` : "",
    "VIKTIGT: Uteslut stora rikstäckande koncerner och kända kedjor (t.ex. Skanska, NCC, Peab, Veidekke).",
    "Ta bara med lokala eller regionala små och medelstora företag med egen webbplats.",
    "Ange företagets officiella webbplats (domän) så exakt du kan.",
    "Gissa inte e-postadresser – bara namn, webbplats, ort och en kort storleksuppgift.",
    "Svara som json.",
  ]
    .filter(Boolean)
    .join(" ");

  const res = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Lovable-API-Key": apiKey,
      "X-Lovable-AIG-SDK": "fetch",
    },
    body: JSON.stringify({
      model: "openai/gpt-6-astra",
      input: prompt,
      stream: true,
      reasoning: { effort: "low", summary: "auto" },
      text: {
        format: {
          type: "json_schema",
          name: "companies",
          strict: true,
          schema: CANDIDATE_SCHEMA,
        },
      },
    }),
  });

  if (!res.ok || !res.body) {
    const body = await res.text().catch(() => "");
    if (res.status === 402) throw new Error("AI-krediterna är slut – fyll på i Lovable.");
    if (res.status === 429) throw new Error("För många AI-förfrågningar just nu. Försök igen snart.");
    console.error("lead search gateway error", res.status, body.slice(0, 500));
    throw new Error("AI-sökningen misslyckades.");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const evt = JSON.parse(payload) as {
          type?: string;
          delta?: string;
          response?: { output_text?: string };
        };
        if (evt.type === "response.output_text.delta" && typeof evt.delta === "string") {
          text += evt.delta;
        } else if (evt.type === "response.completed" && evt.response?.output_text) {
          if (!text) text = evt.response.output_text;
        }
      } catch {
        /* ignorera ofullständiga event */
      }
    }
  }

  let parsed: { companies?: Array<CandidateCompany> } = {};
  try {
    parsed = JSON.parse(text) as { companies?: Array<CandidateCompany> };
  } catch {
    console.error("lead search: kunde inte tolka AI-svar", text.slice(0, 300));
    return [];
  }

  const BIG_FIRM_RE = /(skanska|ncc|peab|veidekke|jm\b|serneke|nccs|rikstäckande|koncern|börsnoterad|50\+|500\+|1000\+)/i;

  return (parsed.companies ?? [])
    .filter((c) => c?.company_name && c?.website)
    .slice(0, filters.limit)
    .map((c) => ({
      company_name: String(c.company_name).slice(0, 160),
      website: normalizeUrl(String(c.website)),
      city: c.city ? String(c.city).slice(0, 80) : null,
      size_hint: c.size_hint ? String(c.size_hint).slice(0, 80) : null,
    }))
    .filter((c) => !!c.website)
    .filter((c) => !BIG_FIRM_RE.test(`${c.company_name} ${c.size_hint ?? ""}`));
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, "");
  if (!trimmed) return "";
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withProto);
    if (!u.hostname.includes(".")) return "";
    return `${u.protocol}//${u.hostname}`;
  } catch {
    return "";
  }
}

const BAD_EMAIL_PATTERN =
  /(no-?reply|noreply|donotreply|example\.|sentry|wixpress|@localhost|\.(png|jpg|jpeg|gif|webp|svg|css|js)$)/i;

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

const CONTACT_PATHS = ["", "/kontakt", "/kontakta-oss", "/om-oss", "/contact"];

/** Hämtar publika e-postadresser + telefon från företagets webbplats. */
export async function extractContactFromSite(
  website: string,
): Promise<{ email: string | null; phone: string | null; sourceUrl: string | null }> {
  let host = "";
  try {
    host = new URL(website).hostname.replace(/^www\./, "");
  } catch {
    return { email: null, phone: null, sourceUrl: null };
  }

  const found: Array<{ email: string; url: string }> = [];
  let phone: string | null = null;

  for (const path of CONTACT_PATHS) {
    const url = `${website}${path}`;
    let html = "";
    try {
      const res = await fetch(url, {
        redirect: "follow",
        headers: { "User-Agent": "ByggliggarenLeadBot/1.0 (+https://byggliggaren.com)" },
      });
      if (!res.ok) continue;
      html = (await res.text()).slice(0, 400_000);
    } catch {
      continue;
    }

    for (const match of html.match(EMAIL_RE) ?? []) {
      const email = match.toLowerCase();
      if (BAD_EMAIL_PATTERN.test(email)) continue;
      if (!found.some((f) => f.email === email)) found.push({ email, url });
    }
    if (!phone) {
      const tel = html.match(/href="tel:([^"]{6,25})"/i)?.[1];
      if (tel) phone = tel.replace(/[^0-9+]/g, "");
    }
    if (found.length > 0) break;
  }

  if (found.length === 0) return { email: null, phone: null, sourceUrl: null };

  // Föredra adress på företagets egen domän, gärna info@/kontakt@.
  const onDomain = found.filter((f) => f.email.endsWith(`@${host}`) || f.email.includes(host));
  const pool = onDomain.length > 0 ? onDomain : found;
  const preferred =
    pool.find((f) => /^(info|kontakt|mail|hej|office)@/.test(f.email)) ?? pool[0];

  return { email: preferred.email, phone, sourceUrl: preferred.url };
}
