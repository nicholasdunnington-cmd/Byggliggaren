import { useEffect, useState } from "react";
import { Star, X } from "lucide-react";
import { logNotice } from "@/lib/notice-log";
import { claimNoticeSlot } from "@/lib/notice-slot";

export const REVIEW_URL =
  "https://www.google.se/search?ibp=gwp;0,7&q=Byggliggaren.com&ludocid=8022238724288866023&lsig=AB86z5W-7vC8gdJryPEYSfPf13_i#lkt=LocalPoiReviews&lpg=cid:CgIgAQ%3D%3D";

const SNOOZE_DAYS = 21;
const DAY = 86_400_000;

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
  /** "Senare"/krysset: visas igen efter så många dagar (Admin → Notiser). */
  laterDays?: number;
  /** Visar "Ej intresserad": 0 = aldrig igen, annars igen efter så många dagar. */
  optoutDays?: number;
  optoutLabel?: string;
  /** Sätts till false när servern redan tagit hänsyn till personens svar (inloggade). */
  localGate?: boolean;
  /** Translated name of the close button on pages with a language choice. */
  closeLabel?: string;
};

export function ReviewPrompt({
  eligible,
  storageKey,
  title = "Nöjd med Byggliggaren?",
  body = "Ge oss gärna en recension – det tar 30 sekunder och hjälper oss enormt.",
  ctaLabel = "Ge oss en recension",
  laterLabel = "Senare",
  noticeId,
  laterDays = SNOOZE_DAYS,
  optoutDays,
  optoutLabel = "Ej intresserad",
  localGate = true,
  closeLabel = "Stäng",
}: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!eligible) return;
    if (localGate) {
      let stored: string | null = null;
      try {
        stored = window.localStorage.getItem(storageKey);
      } catch {
        return;
      }
      if (stored === "done" || stored === "optout") return;
      if (stored && (stored.startsWith("later:") || stored.startsWith("optout:"))) {
        const until = Number(stored.slice(stored.indexOf(":") + 1));
        if (Number.isFinite(until) && Date.now() < until) return;
      }
    }
    // Diskret: visa först efter en liten stund så det inte känns påstridigt.
    const timer = setTimeout(() => {
      if (noticeId && !claimNoticeSlot(noticeId)) return;
      setVisible(true);
      if (noticeId) logNotice(noticeId, "shown");
    }, 7000);
    return () => clearTimeout(timer);
  }, [eligible, storageKey, noticeId, localGate]);

  function later() {
    return `later:${Date.now() + laterDays * DAY}`;
  }

  function optout() {
    return optoutDays ? `optout:${Date.now() + optoutDays * DAY}` : "optout";
  }

  function remember(value: string) {
    if (noticeId) logNotice(noticeId, value === "done" ? "cta" : value.startsWith("optout") ? "optout" : "later");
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
          onClick={() => remember(later())}
          aria-label={closeLabel}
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
            onClick={() => remember(later())}
            className="rounded-md px-3 py-2 text-xs text-muted-foreground hover:text-foreground"
          >
            {laterLabel}
          </button>
        </div>
        {optoutDays !== undefined && (
          <button
            onClick={() => remember(optout())}
            className="mt-2 w-full text-left text-[11px] text-muted-foreground underline underline-offset-2 hover:text-foreground"
          >
            {optoutLabel}
          </button>
        )}
      </div>
    </div>
  );
}
