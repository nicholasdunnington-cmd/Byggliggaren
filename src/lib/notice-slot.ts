/**
 * Max en notis per inloggning: första notisen som hinner boka platsen visas,
 * övriga hålls tillbaka till nästa inloggning/session.
 */
const SLOT_KEY = "byggliggaren:notice-slot";

export function claimNoticeSlot(id: string): boolean {
  try {
    const current = window.sessionStorage.getItem(SLOT_KEY);
    if (current && current !== id) return false;
    window.sessionStorage.setItem(SLOT_KEY, id);
    return true;
  } catch {
    return true;
  }
}

/** Permanent avstängning per användare ("Skicka inte detta till mig igen"). */
export function optOutKey(noticeId: string, userId: string) {
  return `byggliggaren:notice-optout:${noticeId}:${userId}`;
}

export function isOptedOut(noticeId: string, userId: string): boolean {
  try {
    return window.localStorage.getItem(optOutKey(noticeId, userId)) === "1";
  } catch {
    return false;
  }
}

export function setOptedOut(noticeId: string, userId: string) {
  try {
    window.localStorage.setItem(optOutKey(noticeId, userId), "1");
  } catch {
    /* ignorera */
  }
}
