import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { LOCATION_HELP } from "@/lib/location-help-i18n";
import type { Lang } from "@/lib/checkin-i18n";
import type { PositionFailure } from "@/lib/checkin-position";
import { useAppMode } from "@/lib/app-mode";

export function LocationHelpDialog({ reason, lang, restaurant = false, onClose, onRetry }: {
  reason: PositionFailure | null; lang: Lang; restaurant?: boolean; onClose: () => void; onRetry: () => void;
}) {
  const [phone, setPhone] = useState<"ios" | "android">("ios");
  const { native } = useAppMode();
  useEffect(() => { setPhone(/Android/i.test(navigator.userAgent) ? "android" : "ios"); }, []);
  const [denied, unavailable, ios, android, permission, web, signal, retry, close] = LOCATION_HELP[lang];
  return (
    <Dialog open={reason !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent dir={lang === "ar" ? "rtl" : "ltr"} className={`${restaurant ? "theme-loggen" : ""} max-h-[85dvh] overflow-y-auto rounded-md [overflow-wrap:anywhere] [&>*]:min-w-0 [&>[data-slot=dialog-close]]:hidden`}>
        <DialogHeader>
          <DialogTitle>{reason === "denied" ? denied : unavailable}</DialogTitle>
          <DialogDescription>{reason === "denied" ? denied + "." : signal}</DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Button variant={phone === "ios" ? "default" : "outline"} aria-pressed={phone === "ios"} onClick={() => setPhone("ios")}>iPhone / iPad</Button>
          <Button variant={phone === "android" ? "default" : "outline"} aria-pressed={phone === "android"} onClick={() => setPhone("android")}>Android</Button>
        </div>
        <ol className="list-decimal space-y-3 ps-5 text-sm leading-relaxed">
          <li>{phone === "ios" ? ios : android}</li>
          <li>{permission}</li>
          {!native && <li>{web}</li>}
        </ol>
        <div className="grid grid-cols-2 gap-2">
          <Button className="h-auto min-h-11 whitespace-normal" variant="outline" onClick={onClose}>{close}</Button>
          <Button className="h-auto min-h-11 whitespace-normal" onClick={onRetry}>{retry}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
