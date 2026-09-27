import { logNoticeEvent } from "./notices.functions";

/** Loggar visning/respons på en popup. Tyst vid fel. */
export function logNotice(noticeId: string, event: string, projectId?: string | null) {
  logNoticeEvent({ data: { noticeId, event, projectId: projectId ?? null } }).catch(() => {});
}
