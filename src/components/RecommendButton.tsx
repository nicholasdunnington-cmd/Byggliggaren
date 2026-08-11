import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ThumbsUp, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CtaPill } from "@/components/CtaPill";
import { createRecommendation } from "@/lib/recommendations.functions";
import { sendTransactionalEmail } from "@/lib/email/send";

export function RecommendButton() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const create = useServerFn(createRecommendation);

  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

  async function handleSend() {
    if (!valid || sending) return;
    setSending(true);
    try {
      const res = await create({ data: { recipientEmail: email.trim().toLowerCase() } });
      await sendTransactionalEmail({
        templateName: "recommendation",
        recipientEmail: res.recipientEmail,
        idempotencyKey: `recommendation-${res.id}`,
        templateData: {
          senderName: res.senderName,
          ctaUrl: `${typeof window !== "undefined" ? window.location.origin : "https://byggliggaren.com"}/api/public/r/${res.token}`,
        },
      });
      toast.success(`Rekommendation skickad till ${res.recipientEmail}`);
      setEmail("");
      setOpen(false);
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte skicka rekommendationen");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
        aria-label="Rekommendera Byggliggaren"
      >
        <ThumbsUp className="h-4 w-4" />
        <span className="hidden sm:inline">Rekommendera</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Rekommendera Byggliggaren</DialogTitle>
            <DialogDescription>
              Fyll i e-postadressen till din kontakt. Vi skickar ett kort mail som berättar att du
              rekommenderar Byggliggaren, med en länk till Byggliggaren.com.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="rec-email">Kontaktens e-post</Label>
            <Input
              id="rec-email"
              type="email"
              inputMode="email"
              autoComplete="off"
              placeholder="namn@foretag.se"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <DialogFooter className="pt-2">
            <CtaPill size="sm" onClick={handleSend} disabled={!valid || sending}>
              {sending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Skicka rekommendation
            </CtaPill>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
