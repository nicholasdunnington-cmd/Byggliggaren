const ORIGIN = "https://byggliggaren.com";
export const SPEED_PAGES = [
  { page: "Startsida", url: `${ORIGIN}/` },
  { page: "Inloggning", url: `${ORIGIN}/login` },
];

async function measure(url: string) {
  const t0 = Date.now();
  try {
    const res = await fetch(`${url}${url.includes("?") ? "&" : "?"}notrack=1&_t=${t0}`, {
      headers: { "cache-control": "no-cache", "user-agent": "Byggliggaren-Speedcheck/1.0" },
    });
    const reader = res.body?.getReader();
    let ttfb = Date.now() - t0;
    let bytes = 0;
    if (reader) {
      let first = true;
      for (;;) {
        const { done, value } = await reader.read();
        if (first) { ttfb = Date.now() - t0; first = false; }
        if (done) break;
        bytes += value?.byteLength ?? 0;
      }
    }
    return { status: res.status, ttfb_ms: ttfb, total_ms: Date.now() - t0, bytes };
  } catch {
    return { status: 0, ttfb_ms: null, total_ms: Date.now() - t0, bytes: 0 };
  }
}

export async function runSpeedChecks(source: "manual" | "auto") {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const rows = [];
  for (const p of SPEED_PAGES) {
    // tre mätningar, medianen sparas för stabilare värden
    const runs = [await measure(p.url), await measure(p.url), await measure(p.url)];
    runs.sort((a, b) => a.total_ms - b.total_ms);
    rows.push({ ...p, ...runs[1], source });
  }
  await supabaseAdmin.from("page_speed_checks" as any).insert(rows as any);
  return rows;
}
