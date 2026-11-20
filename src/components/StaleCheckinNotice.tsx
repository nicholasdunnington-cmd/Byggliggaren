import { getSiteBrand } from "@/lib/site-brand";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Clock, X } from "lucide-react";
import { getStaleCheckinNotice } from "@/lib/open-checkins-notice.functions";
import { logNotice } from "@/lib/notice-log";
import { claimNoticeSlot, isOptedOut, setOptedOut } from "@/lib/notice-slot";

const NOTICE_ID = "stale-checkin";

type Notice = {
  projectId: string;
  projectName: string;
  people: number;
  maxHours: number;
};

/** Visas max en gång per kalendermånad per administratör. */
function monthKey(userId: string) {
  const now = new Date();
  return `stale-checkin-notice:${userId}:${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function StaleCheckinNotice({ userId }: { userId: string | null }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [thresholdHours, setThresholdHours] = useState(16);
  const [visible, setVisible] = useState(false);
  const check = useServerFn(getStaleCheckinNotice);

  useEffect(() => {
    if (!userId) return;
    if (isOptedOut(NOTICE_ID, userId)) return;
    let key: string;
    try {
      key = monthKey(userId);
      if (window.localStorage.getItem(key) === "shown") return;
    } catch {
      return;
    }
    let cancelled = false;
    check({})
      .then((res) => {
        if (cancelled || !res?.projects?.length) return;
        if (!claimNoticeSlot(NOTICE_ID)) return;
        setNotices(res.projects as Notice[]);
        logNotice("stale_checkin", "shown", (res.projects[0] as Notice).projectId);
        setThresholdHours(res.thresholdHours ?? 16);
        setVisible(true);
        try {
          window.localStorage.setItem(key, "shown");
        } catch {
          /* ignorera */
        }
      })
      .catch(() => {
        /* tyst */
      });
    return () => {
      cancelled = true;
    };
  }, [userId, check]);

  if (!visible || notices.length === 0) return null;
  const primary = notices[0]!;

  return (
    <div
      role="dialog"
      aria-label="Personer kvar incheckade"
      className="no-print fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[360px] animate-in fade-in slide-in-from-bottom-4 duration-500"
    >
      <div className="relative rounded-xl border border-border bg-card shadow-lg p-4">
        <button
          onClick={() => {
            logNotice("stale_checkin", "dismiss", primary.projectId);
            setVisible(false);
          }}
          aria-label="Stäng"
          className="absolute right-2 top-2 p-1.5 text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex items-start gap-3 pr-6">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-accent/15 text-brand-accent">
            <Clock className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-semibold">Personer kvar incheckade</div>
            <p className="mt-1 text-xs text-muted-foreground leading-snug">
              {notices.length === 1 ? (
                <>
                  I <strong>{primary.projectName}</strong> har {primary.people}{" "}
                  {primary.people === 1 ? "person" : "personer"} varit incheckade i över{" "}
                  {primary.maxHours} timmar utan att checka ut.
                </>
              ) : (
                <>
                  I {notices.length} {getSiteBrand() === "byggliggaren" ? "projekt" : notices.length === 1 ? "verksamhet" : "verksamheter"} finns personer som varit incheckade i mer än{" "}
                  {thresholdHours} timmar utan att checka ut – längst i{" "}
                  <strong>{primary.projectName}</strong> ({primary.maxHours} timmar).
                </>
              )}{" "}
              Slå gärna på automatisk utcheckning under Inställningar så sker utcheckningen
              automatiskt varje kväll.
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Link
            to="/projects/$id/autologout"
            params={{ id: primary.projectId }}
            onClick={() => {
              logNotice("stale_checkin", "cta", primary.projectId);
              setVisible(false);
            }}
            className="inline-flex flex-1 items-center justify-center rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            Slå på automatisk utcheckning
          </Link>
          <button
            onClick={() => {
              logNotice("stale_checkin", "later", primary.projectId);
              setVisible(false);
            }}
            className="rounded-md px-3 py-2 text-xs text-muted-foreground hover:text-foreground"
          >
            Senare
          </button>
        </div>
        <button
          onClick={() => {
            if (userId) setOptedOut(NOTICE_ID, userId);
            logNotice("stale_checkin", "optout", primary.projectId);
            setVisible(false);
          }}
          className="mt-2 w-full text-left text-[11px] text-muted-foreground underline underline-offset-2 hover:text-foreground"
        >
          Skicka inte information likt detta till mig igen
        </button>
      </div>
    </div>
  );
}
