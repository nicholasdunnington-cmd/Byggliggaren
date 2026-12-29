import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Bell } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { NOTIFICATION_LIMIT, forSite, notificationWhen, safeNotificationUrl, unreadCount, type UserNotification } from "@/lib/user-notifications";
import { useAppMode } from "@/lib/app-mode";
import { useNoticeAllowed } from "@/lib/use-notice-plan";
import { getComplianceNotice, type ComplianceGap } from "@/lib/compliance-notice.functions";
import { getStaleCheckinNotice } from "@/lib/open-checkins-notice.functions";
import { needsContactEmail } from "@/lib/account-contact";
import { accountContactKey, readAccountContact } from "@/lib/account-contact-store";
import { logNotice } from "@/lib/notice-log";
import {
  formatComplianceBellItem,
  formatContactReminderBellItem,
  formatStaleCheckinBellItem,
  shouldShowBellNotices,
  type AppBellItem,
  type AppBellNoticeId,
  type StaleCheckinProject,
} from "@/lib/app-bell-notices";

type Props = { userId: string | null; brand: string; loginEmail?: string | null; staff?: boolean; themeClass?: string; triggerClassName?: string };

/** Klockan i sidhuvudet: samlar det som rör användaren på ett ställe. Tyst – ingen ljudsignal, inga mejl. */
export function NotificationBell({ userId, brand, loginEmail = null, staff = false, themeClass = "", triggerClassName = "" }: Props) {
  const qc = useQueryClient();
  const router = useRouter();
  const appMode = useAppMode();
  const [open, setOpen] = useState(false);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [dismissed, setDismissed] = useState<Set<AppBellNoticeId>>(new Set());
  const [contactClosed, setContactClosed] = useState(true);
  const loggedShown = useRef<Set<string>>(new Set());
  const queryKey = ["user-notifications", userId, brand];

  const bellMode = appMode.ready && shouldShowBellNotices(appMode.native, brand, staff);
  const complianceAllowed = useNoticeAllowed(bellMode ? userId : null, "compliance");
  const staleAllowed = useNoticeAllowed(bellMode ? userId : null, "stale_checkin");
  const contactAllowed = useNoticeAllowed(bellMode ? userId : null, "contact_reminder");
  const checkCompliance = useServerFn(getComplianceNotice);
  const checkStale = useServerFn(getStaleCheckinNotice);
  const contactKey = `contact-reminder:${userId ?? ""}`;

  useEffect(() => {
    if (bellMode && userId) setContactClosed(window.localStorage.getItem(contactKey) === "1");
  }, [bellMode, userId, contactKey]);

  const { data: complianceRes } = useQuery({
    queryKey: ["bell-compliance", userId, brand],
    enabled: bellMode && !!userId && complianceAllowed && !dismissed.has("compliance"),
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: () => checkCompliance({}),
  });
  const { data: staleRes } = useQuery({
    queryKey: ["bell-stale-checkin", userId, brand],
    enabled: bellMode && !!userId && staleAllowed && !dismissed.has("stale_checkin"),
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: () => checkStale({}),
  });
  const needContact = bellMode && !!userId && contactAllowed && !contactClosed && !dismissed.has("contact_reminder") && needsContactEmail(loginEmail);
  const { data: contactData } = useQuery({
    queryKey: accountContactKey(userId ?? ""),
    enabled: needContact,
    queryFn: () => readAccountContact(userId ?? ""),
  });

  const { data: items = [] } = useQuery({
    queryKey,
    enabled: !!userId,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<UserNotification[]> => {
      const { data, error } = await supabase.from("user_notifications")
        .select("id,kind,title,body,url,created_at,read_at,site_brand")
        .order("created_at", { ascending: false }).limit(NOTIFICATION_LIMIT * 2);
      if (error) throw error;
      return forSite((data ?? []) as UserNotification[], brand).slice(0, NOTIFICATION_LIMIT);
    },
  });

  const bellItems: AppBellItem[] = [];
  if (bellMode) {
    if (complianceAllowed && !dismissed.has("compliance")) {
      const item = formatComplianceBellItem((complianceRes?.projects ?? []) as ComplianceGap[], brand);
      if (item) bellItems.push(item);
    }
    if (staleAllowed && !dismissed.has("stale_checkin")) {
      const item = formatStaleCheckinBellItem((staleRes?.projects ?? []) as StaleCheckinProject[], staleRes?.thresholdHours ?? 16, brand);
      if (item) bellItems.push(item);
    }
    if (needContact && contactData && needsContactEmail(loginEmail, contactData.shown.contact_email)) {
      bellItems.push(formatContactReminderBellItem());
    }
  }
  const unread = unreadCount(items) + bellItems.length;

  function dismissBell(item: AppBellItem, event: "cta" | "later" | "optout" | "close") {
    setDismissed((prev) => new Set(prev).add(item.id));
    if (item.id === "contact_reminder") {
      if (event === "close") {
        window.localStorage.setItem(contactKey, "1");
        setContactClosed(true);
      }
      return;
    }
    if (event !== "close") {
      logNotice(item.id, event, item.projectId);
      void qc.invalidateQueries({ queryKey: ["notice-plan", userId] });
    }
  }

  async function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) return;
    for (const b of bellItems) {
      if (b.id === "contact_reminder" || loggedShown.current.has(b.id)) continue;
      loggedShown.current.add(b.id);
      logNotice(b.id, "shown", b.projectId);
    }
    const ids = items.filter((n) => !n.read_at).map((n) => n.id);
    if (!ids.length) return;
    // Markeras som lästa när listan öppnas; de nya behåller sin prick tills listan stängs.
    setFresh(new Set(ids));
    const now = new Date().toISOString();
    qc.setQueryData<UserNotification[]>(queryKey, (prev) => (prev ?? []).map((n) => (ids.includes(n.id) ? { ...n, read_at: now } : n)));
    const { error } = await supabase.from("user_notifications").update({ read_at: now }).in("id", ids);
    if (error) void qc.invalidateQueries({ queryKey });
  }

  if (!userId) return null;
  return (
    <Popover open={open} onOpenChange={(o) => void onOpenChange(o)}>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label={unread ? `Notiser, ${unread} olästa` : "Notiser"}
          className={`relative h-10 w-10 shrink-0 ${triggerClassName}`}>
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-destructive-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={10} collisionPadding={12} className={`${themeClass} w-80 max-w-[calc(100vw-24px)] rounded-md p-0`}>
        <div className="border-b border-border px-4 py-3 text-sm font-semibold">Notiser</div>
        {items.length === 0 && bellItems.length === 0 ? (
          <p className="px-4 py-6 text-sm text-muted-foreground">
            {brand === "byggliggaren"
              ? "Inget nytt. Här samlas projektinbjudningar, saknade uppgifter, föreslagna ändringar och personer som står kvar som incheckade."
              : "Inget nytt. Här samlas inbjudningar, ändringar i schemat, saknade uppgifter, godkända timmar och personer som står kvar som incheckade."}
          </p>
        ) : (
          <ul className="max-h-[60vh] divide-y divide-border overflow-y-auto">
            {bellItems.map((b) => (
              <li key={b.id} className="px-4 py-3">
                <button type="button" className="grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-2 text-left hover:opacity-80"
                  onClick={() => { if (b.id !== "contact_reminder") dismissBell(b, "cta"); setOpen(false); router.history.push(safeNotificationUrl(b.url)); }}>
                  <span aria-hidden="true" className="mt-1.5 h-2 w-2 rounded-full bg-primary" />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">{b.title}</span>
                    <span className="block text-xs text-muted-foreground">{b.body}</span>
                    <span className="mt-1 inline-block text-xs font-medium text-primary underline underline-offset-2">{b.ctaLabel}</span>
                  </span>
                </button>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 pl-4 text-[11px] text-muted-foreground">
                  {b.hasOptout ? (
                    <>
                      <button type="button" className="hover:text-foreground" onClick={() => dismissBell(b, "later")}>Senare</button>
                      <button type="button" className="underline underline-offset-2 hover:text-foreground" onClick={() => dismissBell(b, "optout")}>Skicka inte igen</button>
                    </>
                  ) : (
                    <button type="button" className="hover:text-foreground" onClick={() => dismissBell(b, "close")}>Stäng</button>
                  )}
                </div>
              </li>
            ))}
            {items.map((n) => (
              <li key={n.id}>
                <button type="button" className="grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-2 px-4 py-3 text-left hover:bg-muted/60"
                  onClick={() => { setOpen(false); router.history.push(safeNotificationUrl(n.url)); }}>
                  <span aria-hidden="true" className={`mt-1.5 h-2 w-2 rounded-full ${fresh.has(n.id) || !n.read_at ? "bg-primary" : "bg-transparent"}`} />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">{n.title}</span>
                    {n.body && <span className="block text-xs text-muted-foreground">{n.body}</span>}
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">{notificationWhen(n.created_at)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
