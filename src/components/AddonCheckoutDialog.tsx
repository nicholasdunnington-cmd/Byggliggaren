import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StripeEmbeddedCheckoutForm } from "@/components/StripeEmbeddedCheckout";
import { useState } from "react";
import { ADDON_PRICE_LABEL } from "@/lib/documents.shared";
import { addonBillingLabel } from "@/lib/construction-addon";
import { CouponBox } from "@/components/CouponBox";

/** Köp av tillägget Arbetsmiljö & Entreprenaddagbok i efterhand; delas av dokument- och dagbokssidan. */
export function AddonCheckoutDialog({ projectId, open, onOpenChange }: { projectId: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [code, setCode] = useState<{ code: string; percent: number; trialDays?: number; addonNet?: number } | null>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden flex flex-col max-h-[90vh]">
        <DialogHeader className="px-6 pt-6 shrink-0">
          <DialogTitle>Arbetsmiljö & Entreprenaddagbok – {code?.addonNet ? addonBillingLabel(code.addonNet * 125) : ADDON_PRICE_LABEL}</DialogTitle>
          <DialogDescription>Ditt abonnemang för personalliggaren fortsätter som vanligt. Det här är ett frivilligt tillägg för entreprenaddagbok, skyddsrond, dokument och arbetsmiljöplan i samma projekt, med egen avgift som kan sägas upp när som helst.</DialogDescription>
        </DialogHeader>
        <div className="p-4 overflow-y-auto overscroll-contain flex-1">
          {open && <StripeEmbeddedCheckoutForm key={code?.code ?? "no-code"} documentsAddon priceId="documents" projectId={projectId} couponCode={code?.code} />}
        </div>
        <div className="px-6 pb-6 pt-2 shrink-0 border-t border-border/60">
          <CouponBox addonOnly applied={code} onApply={setCode} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
