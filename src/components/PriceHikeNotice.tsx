import { useEffect, useState } from "react";
import { X, Info } from "lucide-react";
import { logNotice } from "@/lib/notice-log";
import { claimNoticeSlot } from "@/lib/notice-slot";
import { useNoticeAllowed } from "@/lib/use-notice-plan";

const STORAGE_PREFIX = "price-hike-299:notice:";

/**
 * Engångsnotis för betalande medlemmar: priset på tjänsten har höjts,
 * men aktiva projekt ligger kvar på oförändrad prisnivå så länge de är aktiva.
 * Visas en gång per användare när nästa inloggning sker (har minst ett aktivt projekt).
 */
export function PriceHikeNotice({ userId, show }: { userId: string | null; show: boolean }) {
  const [visible, setVisible] = useState(false);
  // Sajt, period och om kunden redan läst styrs i Admin → Notiser.
  const allowed = useNoticeAllowed(userId, "price_hike");

  useEffect(() => {
    if (!userId || !show || !allowed) return;
    try {
      if (localStorage.getItem(STORAGE_PREFIX + userId)) return;
    } catch {
      /* ignore */
    }
    let cancelled = false;
    const t = setTimeout(() => {
      if (cancelled || !claimNoticeSlot("price_hike")) return;
      setVisible(true);
      logNotice("price_hike", "shown");
    }, 1200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [userId, show, allowed]);

  function dismiss() {
    logNotice("price_hike", "cta");
    if (userId) {
      try {
        localStorage.setItem(STORAGE_PREFIX + userId, "1");
      } catch {
        /* ignore */
      }
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 no-print">
      <div className="relative w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xl">
        <button
          type="button"
          onClick={dismiss}
          aria-label="Stäng meddelande"
          className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
        <p className="flex items-center gap-2 text-base font-semibold text-foreground">
          <Info className="h-5 w-5 text-brand-accent" />
          Uppdaterat pris på tjänsten
        </p>
        <p className="mt-2 text-sm text-muted-foreground [text-wrap:pretty]">
          Vi vill meddela att priset på Byggliggaren har höjts till{" "}
          <span className="font-semibold text-foreground">299 kr/mån exkl. moms</span> per projekt.
        </p>
        <p className="mt-2 text-sm text-muted-foreground [text-wrap:pretty]">
          <span className="font-semibold text-foreground">Dina aktiva projekt påverkas inte</span>{" "}
          – de ligger självklart kvar på oförändrad prisnivå så länge de är aktiva.
        </p>
        <button
          type="button"
          onClick={dismiss}
          className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-brand-accent px-4 py-2 text-sm font-semibold text-brand-accent-foreground hover:opacity-90"
        >
          Jag har läst
        </button>
      </div>
    </div>
  );
}
