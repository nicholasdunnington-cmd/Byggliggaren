import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { LOCATION_HELP } from "@/lib/location-help-i18n";
import type { Lang } from "@/lib/checkin-i18n";
import type { PositionFailure } from "@/lib/checkin-position";
import { useAppMode } from "@/lib/app-mode";
import { MapPin } from "lucide-react";

export function LocationHelpDialog({ reason, lang, restaurant = false, onClose, onRetry }: {
  reason: PositionFailure | null; lang: Lang; restaurant?: boolean; onClose: () => void; onRetry: () => void;
}) {
  const [phone, setPhone] = useState<"ios" | "android">("ios");
  const { native } = useAppMode();
  useEffect(() => { setPhone(/Android/i.test(navigator.userAgent) ? "android" : "ios"); }, []);
  const [denied, unavailable, ios, android, permission, web, signal, retry, close] = LOCATION_HELP[lang];
  const steps = (
    <>
      <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
        <Button className="h-auto min-h-11 whitespace-normal shadow-none transition-none" variant={phone === "ios" ? "default" : "ghost"} aria-pressed={phone === "ios"} onClick={() => setPhone("ios")}>iPhone / iPad</Button>
        <Button className="h-auto min-h-11 whitespace-normal shadow-none transition-none" variant={phone === "android" ? "default" : "ghost"} aria-pressed={phone === "android"} onClick={() => setPhone("android")}>Android</Button>
      </div>
      <ol className="space-y-3 text-sm leading-relaxed">
        {[phone === "ios" ? ios : android, permission, ...(!native ? [web] : [])].map((step, index) => (
          <li key={index} className="grid grid-cols-[1.5rem_minmax(0,1fr)] items-start gap-3">
            <span aria-hidden="true" className="flex h-6 w-6 items-center justify-center rounded-sm bg-muted text-xs font-semibold text-foreground">{index + 1}</span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    </>
  );
  return (
    <Dialog open={reason !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent aria-describedby={reason === "denied" ? undefined : "location-help-description"} data-site={restaurant ? "personalloggen" : "byggliggaren"} dir={lang === "ar" ? "rtl" : "ltr"} className={`location-help ${restaurant ? "theme-loggen" : ""} max-h-[85dvh] overflow-y-auto rounded-md [overflow-wrap:anywhere] [&>*]:min-w-0 [&>[data-slot=dialog-close]]:hidden`}>
        <DialogHeader className="gap-2 text-start">
          <MapPin aria-hidden="true" className="h-6 w-6 text-primary" />
          <DialogTitle className="text-xl leading-tight">{reason === "denied" ? denied : unavailable}</DialogTitle>
          {reason !== "denied" && <DialogDescription id="location-help-description" className="leading-relaxed">{signal}</DialogDescription>}
        </DialogHeader>
        {reason === "denied" ? steps : (
          <details className="rounded-md border p-3">
            <summary className="cursor-pointer text-sm font-medium">{denied}</summary>
            <div className="mt-3 grid gap-4">{steps}</div>
          </details>
        )}
        <div className="grid grid-cols-2 gap-2 border-t pt-4">
          <Button className="h-auto min-h-11 whitespace-normal shadow-none" variant="ghost" onClick={onClose}>{close}</Button>
          <Button className="h-auto min-h-11 whitespace-normal shadow-none" onClick={onRetry}>{retry}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
