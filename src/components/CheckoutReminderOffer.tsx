import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BellRing } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Lang } from "@/lib/checkin-i18n";
import { fill, reminderText } from "@/lib/checkout-reminder";
import { getCheckoutReminderInfo, removeCheckoutReminder, saveCheckoutReminder } from "@/lib/checkout-reminder.functions";
import { currentPushEndpoint, enablePush, isPersonalPhone, pushSupported } from "@/lib/push-client";

type Props = { token: string; projectId: string; employeeId: string; lang: Lang; checkedIn: boolean };

/** Erbjuder den som just checkat in på sin egen mobil en påminnelse om utcheckning. Syns bara när projektet har den påslagen. */
export function CheckoutReminderOffer({ token, projectId, employeeId, lang, checkedIn }: Props) {
  const getInfo = useServerFn(getCheckoutReminderInfo);
  const save = useServerFn(saveCheckoutReminder);
  const remove = useServerFn(removeCheckoutReminder);
  const [state, setState] = useState<"hidden" | "offer" | "on" | "blocked">("hidden");
  const [time, setTime] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const publicKey = useRef("");
  const storageKey = `checkout-reminder:${projectId}`;
  const text = reminderText(lang);
  const sv = lang === "sv";

  useEffect(() => {
    setNote("");
    if (!checkedIn || !pushSupported() || !isPersonalPhone()) { setState("hidden"); return; }
    let cancelled = false;
    (async () => {
      const info = await getInfo({ data: { token } });
      if (cancelled) return;
      if (!info.enabled) { setState("hidden"); return; }
      publicKey.current = info.publicKey;
      setTime(info.time);
      const mine = window.localStorage.getItem(storageKey) === employeeId;
      if (Notification.permission === "denied") { setState(mine ? "blocked" : "hidden"); return; }
      if (mine && Notification.permission === "granted") {
        // Notisadressen kan bytas av telefonen: spara den aktuella på nytt vid varje incheckning.
        const result = await enablePush(info.publicKey, false);
        const saved = result.status === "ok" ? await save({ data: { token, employeeId, lang, ...result.keys } }) : null;
        if (!cancelled) setState(saved?.ok ? "on" : "offer");
        return;
      }
      setState("offer");
    })().catch(() => { if (!cancelled) setState("hidden"); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkedIn, employeeId, token, projectId]);

  async function turnOn() {
    setBusy(true);
    setNote("");
    try {
      // Frågan om notiser måste ställas direkt i knapptrycket, därför är nyckeln hämtad i förväg.
      const result = await enablePush(publicKey.current);
      if (result.status === "ok") {
        const saved = await save({ data: { token, employeeId, lang, ...result.keys } });
        if (saved.ok) {
          window.localStorage.setItem(storageKey, employeeId);
          setTime(saved.time);
          setState("on");
        } else setState("hidden");
      } else if (result.status === "denied") setState("blocked");
      else if (result.status === "open-in-new-tab") setNote(sv ? "Öppna sidan i en egen flik för att slå på påminnelsen." : "Open the page in its own tab to turn on the reminder.");
      else setNote(sv ? "Påminnelsen kunde inte slås på i den här webbläsaren." : "The reminder could not be turned on in this browser.");
    } catch {
      setNote(sv ? "Påminnelsen kunde inte sparas. Försök igen." : "The reminder could not be saved. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    try {
      const endpoint = await currentPushEndpoint();
      if (endpoint) await remove({ data: { token, endpoint } });
    } catch { /* stängs av lokalt även om nätet saknas */ }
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
      {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}
