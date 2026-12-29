import type { ManagedNoticeId, NoticeCommon, NoticeDevice, NoticeMeta, NoticeSite } from "./notice-settings";

const DAY = 86_400_000;

export type NoticeResponse = "cta" | "later" | "dismiss" | "optout";
export type NoticeHistory = { shown: number; last: { event: NoticeResponse; ts: string } | null };
export const EMPTY_HISTORY: NoticeHistory = { shown: 0, last: null };

export type NoticeDecision = { show: boolean; reason: string; until?: string };

/** Dagens datum i svensk tid, YYYY-MM-DD. */
export function stockholmDate(now: Date): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

function fmtDay(ms: number) {
  return stockholmDate(new Date(ms));
}

/** Sammanställer visningar och senaste svar per popup ur loggade händelser (valfri ordning). */
export function buildNoticeHistory(events: { notice_id: string; event: string; ts: string }[]): Map<string, NoticeHistory> {
  const map = new Map<string, NoticeHistory>();
  for (const e of events) {
    const h = map.get(e.notice_id) ?? { shown: 0, last: null };
    if (e.event === "shown") h.shown++;
    else if (e.event === "cta" || e.event === "later" || e.event === "dismiss" || e.event === "optout") {
      if (!h.last || e.ts > h.last.ts) h.last = { event: e.event, ts: e.ts };
    }
    map.set(e.notice_id, h);
  }
  return map;
}

/** Om popupen får visas för en person just nu, utifrån admininställningar och personens tidigare svar. */
export function decideNotice(
  meta: Pick<NoticeMeta, "afterCta">,
  cfg: NoticeCommon,
  site: NoticeSite,
  history: NoticeHistory,
  now: Date,
  /** Var personen är just nu. Utelämnad = platsen prövas inte (t.ex. adminöversikten). */
  device: NoticeDevice | null = null,
): NoticeDecision {
  if (!cfg.enabled) return { show: false, reason: "Avstängd" };
  if (!cfg.sites[site]) return { show: false, reason: "Avstängd på den här sajten" };
  if (device && cfg.platform !== "both" && cfg.platform !== device) return { show: false, reason: device === "app" ? "Visas bara på webben" : "Visas bara i appen" };
  const today = stockholmDate(now);
  if (cfg.starts_on && today < cfg.starts_on) return { show: false, reason: `Startar ${cfg.starts_on}`, until: cfg.starts_on };
  if (cfg.ends_on && today > cfg.ends_on) return { show: false, reason: `Avslutades ${cfg.ends_on}` };
  if (cfg.max_shows > 0 && history.shown >= cfg.max_shows) return { show: false, reason: `Redan visad ${history.shown} gånger` };

  const last = history.last;
  if (last) {
    const at = new Date(last.ts).getTime();
    if (last.event === "optout") {
      if (cfg.optout_days === 0) return { show: false, reason: "Ej intresserad" };
      const until = at + cfg.optout_days * DAY;
      if (now.getTime() < until) return { show: false, reason: `Ej intresserad till ${fmtDay(until)}`, until: fmtDay(until) };
    } else if (last.event === "cta" && meta.afterCta === "done") {
      return { show: false, reason: "Redan klickad" };
    } else {
      const until = at + cfg.later_days * DAY;
      if (now.getTime() < until) return { show: false, reason: `Påminns ${fmtDay(until)}`, until: fmtDay(until) };
    }
  }
  return { show: true, reason: "Visas" };
}

export type NoticePlan = { site: NoticeSite; notices: Record<ManagedNoticeId, NoticeDecision>; ueProjectId: string | null };
