export const DOCUMENT_RETENTION_DAYS = 30;

export function documentRetentionUntil(now: number, existing: string | null = null): string {
  return existing ?? new Date(now + DOCUMENT_RETENTION_DAYS * 86400000).toISOString();
}

export function documentAccess(project: {
  active: boolean | null;
  documents_addon_active: boolean | null;
  documents_retention_until: string | null;
}, now = Date.now()) {
  const until = project.documents_retention_until ? Date.parse(project.documents_retention_until) : null;
  const retained = until !== null && until > now;
  return {
    readable: retained || (until === null && project.documents_addon_active === true),
    locked: retained || project.active !== true || project.documents_addon_active !== true,
    daysLeft: until === null ? null : Math.max(0, Math.ceil((until - now) / 86400000)),
  };
}