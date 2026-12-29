import { getSiteBrand } from "@/lib/site-brand";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ShieldAlert, X } from "lucide-react";
import { getComplianceNotice, type ComplianceGap } from "@/lib/compliance-notice.functions";
import { logNotice } from "@/lib/notice-log";
import { claimNoticeSlot } from "@/lib/notice-slot";
import { useNoticeAllowed } from "@/lib/use-notice-plan";
import { useAppMode } from "@/lib/app-mode";
import { isAppBellBrand } from "@/lib/app-bell-notices";

const NOTICE_ID = "compliance";

function joinSwedish(items: string[]) {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} och ${items[items.length - 1]}`;
}

export function ComplianceNotice({ userId }: { userId: string | null }) {
  const [gaps, setGaps] = useState<ComplianceGap[]>([]);
  const [visible, setVisible] = useState(false);
  const check = useServerFn(getComplianceNotice);
  const appMode = useAppMode();
  const inBell = appMode.native && isAppBellBrand(getSiteBrand());
  const allowed = useNoticeAllowed(appMode.ready && !inBell ? userId : null, "compliance");

  useEffect(() => {
    if (!userId || !appMode.ready || inBell || !allowed) return;
    let cancelled = false;
    check({})
      .then((res) => {
        if (cancelled || !res?.projects?.length) return;
        if (!claimNoticeSlot(NOTICE_ID)) return;
        setGaps(res.projects as ComplianceGap[]);
        logNotice("compliance", "shown", (res.projects[0] as ComplianceGap).projectId);
        setVisible(true);
      })
      .catch(() => {
        /* tyst */
      });
    return () => {
      cancelled = true;
    };
  }, [userId, check, allowed, appMode.ready, inBell]);

  if (!visible || gaps.length === 0) return null;
  const primary = gaps[0]!;

  const missingParts: string[] = [...primary.missingFields];
  if (primary.missingPersonalNumbers > 0) {
    missingParts.push(
      primary.missingPersonalNumbers === 1
        ? `personnummer på 1 ${(getSiteBrand() === "byggliggaren" ? "arbetare" : "medarbetare")}`
        : `personnummer på ${primary.missingPersonalNumbers} ${(getSiteBrand() === "byggliggaren" ? "arbetare" : "medarbetare")}`,
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Uppgifter saknas i personalliggaren"
      className="no-print fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[380px] animate-in fade-in slide-in-from-bottom-4 duration-500"
    >
      <div className="relative rounded-xl border border-border bg-card shadow-lg p-4">
        <button
          onClick={() => {
            logNotice("compliance", "dismiss", primary.projectId);
            setVisible(false);
          }}
          aria-label="Stäng"
          className="absolute right-2 top-2 p-1.5 text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex items-start gap-3 pr-6">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-accent/15 text-brand-accent">
            <ShieldAlert className="h-4 w-4" />
          </span>
          <div>
            <div className="text-sm font-semibold">Uppgifter saknas</div>
            <p className="mt-1 text-xs text-muted-foreground leading-snug">
              I <strong>{primary.projectName}</strong> saknas {joinSwedish(missingParts)}.
              {gaps.length > 1 ? ` Uppgifter saknas även i ${gaps.length - 1} andra ${getSiteBrand() === "byggliggaren" ? "projekt" : "verksamheter"}.` : ""}{" "}
              Dessa uppgifter är viktiga vid en eventuell kontroll från Skatteverket – de ska kunna
              visas direkt {getSiteBrand() === "byggliggaren" ? "på arbetsplatsen" : "i verksamheten"}.
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Link
            to="/projects/$id"
            params={{ id: primary.projectId }}
            onClick={() => {
              logNotice("compliance", "cta", primary.projectId);
              setVisible(false);
            }}
            className="inline-flex flex-1 items-center justify-center rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            Komplettera uppgifter
          </Link>
          <button
            onClick={() => {
              logNotice("compliance", "later", primary.projectId);
              setVisible(false);
            }}
            className="rounded-md px-3 py-2 text-xs text-muted-foreground hover:text-foreground"
          >
            Senare
          </button>
        </div>
        <button
          onClick={() => {
            logNotice("compliance", "optout", primary.projectId);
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
