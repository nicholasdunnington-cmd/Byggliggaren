import { authorizeScheduledHook } from "@/lib/scheduled-hook.server";
import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

let _sb: ReturnType<typeof createClient> | null = null;
function sb() {
  if (!_sb) {
    _sb = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  }
  return _sb;
}

const TZ = "Europe/Stockholm";

/** Local wall-clock parts in Stockholm for a given instant. */
function localParts(d: Date) {
  const fmt = new Intl.DateTimeFormat("sv-SE", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const p: Record<string, string> = {};
  for (const part of fmt.formatToParts(d)) if (part.type !== "literal") p[part.type] = part.value;
  return p;
}

/** Convert a Stockholm wall-clock date+time to a UTC instant. */
function localToUtc(dateStr: string, timeStr: string): Date {
  // Start from the naive interpretation, then correct by the zone offset.
  const naive = new Date(`${dateStr}T${timeStr}:00Z`);
  const p = localParts(naive);
  const asLocal = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
  const offset = asLocal - naive.getTime();
  return new Date(naive.getTime() - offset);
}

export const Route = createFileRoute("/api/public/hooks/auto-checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authorizeScheduledHook(request, "auto-checkout");
        if (denied) return denied;
        const now = new Date();
        const p = localParts(now);
        const dateStr = `${p.year}-${p.month}-${p.day}`;
        const nowMinutes = Number(p.hour) * 60 + Number(p.minute);
        // 0 = måndag ... 6 = söndag
        const jsDay = new Date(`${dateStr}T12:00:00Z`).getUTCDay();
        const weekday = (jsDay + 6) % 7;

        const { data: settings, error: setErr } = await (sb().from("project_auto_checkout") as any)
          .select("project_id, time_local, enabled, weekday")
          .eq("weekday", weekday)
          .eq("enabled", true);

        if (setErr) {
          console.error("auto-checkout settings error", setErr);
          return Response.json({ error: setErr.message }, { status: 500 });
        }

        const due = ((settings as Array<{ project_id: string; time_local: string }>) ?? []).filter((s) => {
          const [h, m] = (s.time_local || "").slice(0, 5).split(":").map(Number);
          if (!Number.isFinite(h) || !Number.isFinite(m)) return false;
          return h * 60 + m <= nowMinutes;
        });

        const results: Array<{ projectId: string; checkedOut: number; error?: string }> = [];

        for (const s of due) {
          const time = s.time_local.slice(0, 5);
          const cutoff = localToUtc(dateStr, time);

          // Only active projects.
          const { data: project } = await (sb().from("projects") as any)
            .select("id, active")
            .eq("id", s.project_id)
            .maybeSingle();
          if (!project?.active) continue;

          const { data: rows, error: ciErr } = await (sb().from("check_ins") as any)
            .select("employee_id, type, ts")
            .eq("project_id", s.project_id)
            .order("ts", { ascending: false })
            .limit(5000);
          if (ciErr) {
            results.push({ projectId: s.project_id, checkedOut: 0, error: ciErr.message });
            continue;
          }

          const latest = new Map<string, { type: string; ts: string }>();
          for (const r of (rows as Array<{ employee_id: string; type: string; ts: string }>) ?? []) {
            if (!latest.has(r.employee_id)) latest.set(r.employee_id, { type: r.type, ts: r.ts });
          }

          const toClose = [...latest.entries()]
            .filter(([, v]) => v.type === "in" && new Date(v.ts).getTime() < cutoff.getTime())
            .map(([employeeId]) => ({
              project_id: s.project_id,
              employee_id: employeeId,
              type: "out" as const,
              ts: cutoff.toISOString(),
            }));

          if (toClose.length === 0) {
            results.push({ projectId: s.project_id, checkedOut: 0 });
            continue;
          }

          const { error: insErr } = await (sb().from("check_ins") as any).insert(toClose);
          if (insErr) {
            console.error("auto-checkout insert error", s.project_id, insErr);
            results.push({ projectId: s.project_id, checkedOut: 0, error: insErr.message });
          } else {
            results.push({ projectId: s.project_id, checkedOut: toClose.length });
          }
        }

        // Efter den automatiska utcheckningen: påminn den som fortfarande står kvar vid projektets valda tid.
        let reminders: unknown = null;
        try {
          const { runCheckoutReminders } = await import("@/lib/checkout-reminder.server");
          reminders = await runCheckoutReminders(now);
        } catch (e) {
          console.error("checkout reminders failed", e);
        }

        // Påminnelse om skyddsrond på vald veckodag och tid (samma kvartskontroll, inget eget schema).
        let safetyRounds: unknown = null;
        try {
          const { runSafetyRoundReminders } = await import("@/lib/safety-round-reminder.server");
          safetyRounds = await runSafetyRoundReminders(now);
        } catch (e) {
          console.error("safety round reminders failed", e);
        }

        return Response.json({
          safetyRounds,
          weekday,
          localTime: `${p.hour}:${p.minute}`,
          projectsDue: due.length,
          results,
          reminders,
        });
      },
    },
  },
});
