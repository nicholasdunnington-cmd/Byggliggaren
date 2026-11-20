import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MarketingCheck } from "@/components/MarketingCheck";
import { supabase } from "@/integrations/supabase/client";
import { logNotice } from "@/lib/notice-log";
import { claimNoticeSlot } from "@/lib/notice-slot";
import { useNoticePlan } from "@/lib/use-notice-plan";

const KEY = "byggliggaren-welcome-idscan-v1";

/** One-time info after login (Byggliggaren only): new users get start steps, existing users learn about ID-skanning. */
export function WelcomeInfoDialog({ isNewCustomer, ready }: { isNewCustomer: boolean; ready: boolean }) {
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [mode, setMode] = useState<"new" | "existing">("existing");
  const [authId, setAuthId] = useState<string | null>(null);
  // Om rutan får visas (sajt, av/på) styrs i Admin → Notiser.
  const { data: plan } = useNoticePlan(authId);
  const allowed = !!plan?.notices.welcome?.show;

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setAuthId(data.user?.id ?? null));
  }, []);

  useEffect(() => {
    if (!ready || !authId || !allowed) return;
    try {
      if (window.localStorage.getItem(`${KEY}:${authId}`)) return;
    } catch { return; }
    // Befintliga kunder: ge en tidsbegränsad nyhet (t.ex. UE-kontrollen) försteg.
    const t = setTimeout(() => {
      if (!claimNoticeSlot("welcome")) return;
      setUserId(authId);
      setMode(isNewCustomer ? "new" : "existing");
      setOpen(true);
      logNotice("welcome", "shown");
    }, isNewCustomer ? 0 : 1000);
    return () => clearTimeout(t);
  }, [ready, isNewCustomer, authId, allowed]);

  function close() {
    logNotice("welcome", "cta");
    if (userId) {
      try { window.localStorage.setItem(`${KEY}:${userId}`, "1"); } catch { /* ignore */ }
    }
    setOpen(false);
  }

  const items = mode === "new"
    ? [
        "Skapa projektet med adress och startdatum – det tar under en minut.",
        "Skriv ut QR-koden och sätt upp den på arbetsplatsen.",
        "Personalen skannar QR-koden. Med ID-skanning fylls namn och personnummer i från ID-kortet eller passet – kontrollera och checka in.",
      ]
    : [
        "Nytt: ID-skanning gör registreringen snabbare för nya personer på arbetsplatsen.",
        "Håll ID-kortet, körkortet eller passet framför kameran så fylls namn och personnummer i automatiskt.",
        "Uppgifterna bekräftas innan de sparas och bilden sparas inte.",
      ];

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) close(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{mode === "new" ? "Kom igång på några minuter" : "Nyhet: ID-skanning"}</DialogTitle>
          <DialogDescription>
            {mode === "new"
              ? "Så här startar du ditt första projekt."
              : "Finns i menyn med tre punkter vid incheckning och när du lägger till personal."}
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-3 text-sm">
          {items.map((t) => (
            <li key={t} className="flex items-start gap-2"><MarketingCheck /><span>{t}</span></li>
          ))}
        </ul>
        <Button onClick={close} className="w-full">{mode === "new" ? "Sätt igång" : "Uppfattat"}</Button>
      </DialogContent>
    </Dialog>
  );
}
