import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StripeEmbeddedCheckoutForm } from "@/components/StripeEmbeddedCheckout";
import { ADDON_PRICE_LABEL } from "@/lib/documents.shared";

/** Köp av tillägget Arbetsmiljö & Entreprenaddagbok i efterhand; delas av dokument- och dagbokssidan. */
export function AddonCheckoutDialog({ projectId, open, onOpenChange }: { projectId: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden flex flex-col max-h-[90vh]">
        <DialogHeader className="px-6 pt-6 shrink-0">
          <DialogTitle>Arbetsmiljö & Entreprenaddagbok – {ADDON_PRICE_LABEL}</DialogTitle>
          <DialogDescription>Ditt abonnemang för personalliggaren fortsätter som vanligt. Det här är ett frivilligt tillägg för entreprenaddagbok, skyddsrond, dokument och arbetsmiljöplan i samma projekt, med egen avgift som kan sägas upp när som helst.</DialogDescription>
        </DialogHeader>
        <div className="p-4 overflow-y-auto overscroll-contain flex-1">
          {open && <StripeEmbeddedCheckoutForm documentsAddon priceId="documents" projectId={projectId} />}
        </div>
      </DialogContent>
    </Dialog>
  );
}
