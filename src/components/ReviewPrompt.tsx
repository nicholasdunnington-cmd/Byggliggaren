import { useEffect, useState } from "react";
import { Star, X } from "lucide-react";
import { logNotice } from "@/lib/notice-log";

export const REVIEW_URL =
  "https://www.google.se/search?ibp=gwp;0,7&q=Byggliggaren.com&ludocid=8022238724288866023&lsig=AB86z5W-7vC8gdJryPEYSfPf13_i#lkt=LocalPoiReviews&lpg=cid:CgIgAQ%3D%3D";

const SNOOZE_DAYS = 21;

type Props = {
  /** Sant när användaren uppfyller kraven (15 tillfällen eller 25 dagar). */
  eligible: boolean;
  /** Unik nyckel per målgrupp/enhet så vi inte visar den om och om igen. */
  storageKey: string;
  title?: string;
  body?: string;
  ctaLabel?: string;
  laterLabel?: string;
  /** Om satt loggas visning och respons (kräver inloggning). */
  noticeId?: string;
};

export function ReviewPrompt({
  eligible,
  storageKey,
  title = "Nöjd med Byggliggaren?",
  body = "Ge oss gärna en recension – det tar 30 sekunder och hjälper oss enormt.",
  ctaLabel = "Ge oss en recension",
  laterLabel = "Senare",
  noticeId,
}: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!eligible) return;
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(storageKey);
    } catch {
      return;
    }
    if (stored === "done") return;
    if (stored && stored.startsWith("later:")) {
      const until = Number(stored.slice(6));
      if (Number.isFinite(until) && Date.now() < until) return;
    }
    // Diskret: visa först efter en liten stund så det inte känns påstridigt.
    const timer = setTimeout(() => {
      setVisible(true);
      if (noticeId) logNotice(noticeId, "shown");
    }, 7000);
    return () => clearTimeout(timer);
  }, [eligible, storageKey, noticeId]);

  function remember(value: string) {
    if (noticeId) logNotice(noticeId, value === "done" ? "cta" : "later");
    try {
      window.localStorage.setItem(storageKey, value);
    } catch {
      /* ignore */
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label={title}
      className="no-print fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[340px] animate-in fade-in slide-in-from-bottom-4 duration-500"
    >
      <div className="relative rounded-xl border border-border bg-card shadow-lg p-4">
        <button
          onClick={() => remember(`later:${Date.now() + SNOOZE_DAYS * 86_400_000}`)}
          aria-label="Stäng"
          className="absolute right-2 top-2 p-1.5 text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex items-start gap-3 pr-6">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-accent/15 text-brand-accent">
            <Star className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-semibold">{title}</div>
            <p className="mt-1 text-xs text-muted-foreground leading-snug">{body}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <a
            href={REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => remember("done")}
            className="inline-flex flex-1 items-center justify-center rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            {ctaLabel}
          </a>
          <button
            onClick={() => remember(`later:${Date.now() + SNOOZE_DAYS * 86_400_000}`)}
            className="rounded-md px-3 py-2 text-xs text-muted-foreground hover:text-foreground"
          >
            {laterLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
