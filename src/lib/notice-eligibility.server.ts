/**
 * Notiser (t.ex. saknade uppgifter, kvarglömda incheckningar) visas först när
 * projektet verkligen kommit igång och det gått minst två veckor sedan kundens
 * betalning – vi vill inte störa nya kunder under uppstarten.
 */
const MIN_DAYS_SINCE_PAYMENT = 14;

export type NoticeProjectInput = {
  id: string;
  start_date?: string | null;
  created_at?: string | null;
};

export async function filterNoticeEligibleProjects<T extends NoticeProjectInput>(
  supabase: { from: (t: string) => any },
  projects: T[],
  minDaysSincePayment: number = MIN_DAYS_SINCE_PAYMENT,
): Promise<T[]> {
  if (projects.length === 0) return [];
  const now = Date.now();

  // 1) Projektet ska ha kommit igång (startdatum passerat).
  const started = projects.filter((p) => {
    const raw = p.start_date ?? p.created_at ?? null;
    if (!raw) return false;
    const ts = Date.parse(raw);
    return Number.isFinite(ts) && ts <= now;
  });
  if (started.length === 0) return [];

  // 2) Minst 14 dagar sedan kundens första betalning för projektet.
  const { data: receipts } = await supabase
    .from("receipts")
    .select("project_id, created_at")
    .in(
      "project_id",
      started.map((p) => p.id),
    );

  const firstPaid = new Map<string, number>();
  for (const r of (receipts ?? []) as { project_id: string; created_at: string }[]) {
    const ts = Date.parse(r.created_at);
    if (!Number.isFinite(ts)) continue;
    const current = firstPaid.get(r.project_id);
    if (current === undefined || ts < current) firstPaid.set(r.project_id, ts);
  }

  const cutoff = now - minDaysSincePayment * 86_400_000;
  return started.filter((p) => {
    const paid = firstPaid.get(p.id);
    return paid !== undefined && paid <= cutoff;
  });
}
