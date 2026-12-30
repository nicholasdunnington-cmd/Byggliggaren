/** Regler för reviewprojekt och review-konton i superadmin (delas av Projekt och Besökare). */

export type ProjectStatusFilter = "all" | "active" | "inactive";

export function isCountedActiveProject(p: {
  active: boolean;
  is_review?: boolean | null;
  owner_is_review?: boolean | null;
}): boolean {
  return Boolean(p.active) && !p.is_review && !p.owner_is_review;
}

export function filterProjectsByStatus<
  T extends { active: boolean; is_review?: boolean | null; owner_is_review?: boolean | null },
>(rows: T[], mode: ProjectStatusFilter): T[] {
  if (mode === "active") return rows.filter((p) => isCountedActiveProject(p));
  if (mode === "inactive") return rows.filter((p) => !p.active);
  return rows;
}

export function isVisitorReview(
  visitorId: string,
  userId: string | null | undefined,
  reviewUserIds: ReadonlySet<string>,
  reviewVisitorIds: ReadonlySet<string>,
): boolean {
  return Boolean((userId && reviewUserIds.has(userId)) || reviewVisitorIds.has(visitorId));
}

export function filterReviewAnalytics<
  V extends { user_id?: string | null; visitor_id: string; session_id: string },
  E extends { user_id?: string | null; visitor_id: string; session_id: string },
>(
  views: V[],
  events: E[],
  reviewUserIds: ReadonlySet<string>,
  reviewVisitorIds: ReadonlySet<string>,
  showReview: boolean,
): { views: V[]; events: E[] } {
  if (showReview || (reviewUserIds.size === 0 && reviewVisitorIds.size === 0)) {
    return { views, events };
  }
  const excludedVisitors = new Set<string>(reviewVisitorIds);
  const excludedSessions = new Set<string>();
  for (const r of [...views, ...events]) {
    if ((r.user_id && reviewUserIds.has(r.user_id)) || excludedVisitors.has(r.visitor_id)) {
      if (r.visitor_id) excludedVisitors.add(r.visitor_id);
      if (r.session_id) excludedSessions.add(r.session_id);
    }
  }
  const keep = (r: { user_id?: string | null; visitor_id: string; session_id: string }) =>
    !(r.user_id && reviewUserIds.has(r.user_id)) &&
    !excludedVisitors.has(r.visitor_id) &&
    !excludedSessions.has(r.session_id);
  return { views: views.filter(keep), events: events.filter(keep) };
}