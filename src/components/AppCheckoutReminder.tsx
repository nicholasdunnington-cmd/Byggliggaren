import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/checkin-i18n";
import { fill, reminderText } from "@/lib/checkout-reminder";
import { getCheckoutReminderInfo } from "@/lib/checkout-reminder.functions";
import {
  cancelCheckoutNotification, checkoutNotificationAvailable, checkoutNotificationPermission,
  reminderFireAt, scheduleCheckoutNotification,
} from "@/lib/app-checkout-notification";

type Props = { token: string; projectId: string; projectName: string; employeeId: string; lang: Lang; checkedIn: boolean; checkedInAt: string | null };

/**
 * Appskalets motsvarighet till webbens påminnelse: telefonen visar själv en notis med knappen "Checka ut".
 * Syns bara i appen, bara när projektet har påminnelsen påslagen och först efter att personen själv tackat ja.
 */
export function AppCheckoutReminder({ token, projectId, projectName, employeeId, lang, checkedIn, checkedInAt }: Props) {
  const getInfo = useServerFn(getCheckoutReminderInfo);
  const [state, setState] = useState<"hidden" | "offer" | "on" | "blocked">("hidden");
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const storageKey = `checkout-reminder-app:${projectId}`;
  const text = reminderText(lang);
  const optedIn = () => { try { return window.localStorage.getItem(storageKey) === employeeId; } catch { return false; } };

  async function schedule(reminderTime: string) {
    const at = checkedInAt ? reminderFireAt(reminderTime, new Date(checkedInAt), new Date()) : null;
    if (!at) { await cancelCheckoutNotification(projectId); return; }
    await scheduleCheckoutNotification({
      projectId, token, employeeId, at,
      title: text.title, body: fill(text.body, { project: projectName, time: reminderTime }),
      actionTitle: lang === "sv" ? "Checka ut" : "Check out",
    });
  }

  useEffect(() => {
    if (!checkoutNotificationAvailable()) { setState("hidden"); return; }
    let cancelled = false;
    (async () => {
      // Utcheckad: notisen ska aldrig gå till den som inte längre står som incheckad.
      if (!checkedIn) { await cancelCheckoutNotification(projectId); if (!cancelled) setState("hidden"); return; }
      const info = await getInfo({ data: { token } });
      if (cancelled) return;
      if (!info.enabled) { await cancelCheckoutNotification(projectId); setState("hidden"); return; }
      setTime(info.time);
      const mine = optedIn();
      const allowed = await checkoutNotificationPermission(false);
      if (cancelled) return;
      if (allowed === "denied") { setState(mine ? "blocked" : "hidden"); return; }
      if (mine && allowed === "granted") { await schedule(info.time); if (!cancelled) setState("on"); return; }
      setState("offer");
    })().catch(() => { if (!cancelled) setState("hidden"); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkedIn, checkedInAt, employeeId, token, projectId]);

  async function turnOn() {
    setBusy(true);
    try {
      const allowed = await checkoutNotificationPermission(true);
      if (allowed !== "granted") { setState("blocked"); return; }
      try { window.localStorage.setItem(storageKey, employeeId); } catch { /* gäller då bara den här gången */ }
      await schedule(time);
      setState("on");
    } finally { setBusy(false); }
  }

  async function turnOff() {
    setBusy(true);
    await cancelCheckoutNotification(projectId);
    try { window.localStorage.removeItem(storageKey); } catch { /* ignore */ }
    setState("offer");
    setBusy(false);
  }

  if (state === "hidden") return null;
  if (state === "blocked") return <p className="mt-2 text-xs text-muted-foreground">{text.blocked}</p>;
  if (state === "on") {
    return (
      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
        <BellRing className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{fill(text.on, { time })}</span>
        <button type="button" className="underline" disabled={busy} onClick={() => void turnOff()}>{text.off}</button>
      </p>
    );
  }
  return (
    <div className="mt-2">
      <Button type="button" variant="outline" disabled={busy} onClick={() => void turnOn()}
        className="h-auto min-h-10 w-full justify-center gap-2 whitespace-normal rounded-md bg-card py-2 text-sm font-medium">
        <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" /> {text.offer}
      </Button>
    </div>
  );
}
