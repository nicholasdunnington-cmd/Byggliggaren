import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ThumbsUp, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CtaPill } from "@/components/CtaPill";
import { createRecommendation } from "@/lib/recommendations.functions";
import { sendTransactionalEmail } from "@/lib/email/send";
import { supabase } from "@/integrations/supabase/client";
import { REVIEW_URL } from "@/components/ReviewPrompt";

type Props = {
  /** "link" = header text link (default), "ghost" = bordered pill button */
  variant?: "link" | "ghost";
  label?: string;
  className?: string;
};

export function RecommendButton({ variant = "link", label = "Rekommendera", className = "" }: Props) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [sending, setSending] = useState(false);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const create = useServerFn(createRecommendation);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setSignedIn(!!data.session);
    });
    return () => {
      active = false;
    };
  }, []);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const needsName = signedIn === false;
  const nameValid = !needsName || name.trim().length >= 2;
  const valid = emailValid && nameValid;

  async function handleSend() {
    if (!valid || sending) return;
    setSending(true);
    try {
      const recipientEmail = email.trim().toLowerCase();
      if (needsName) {
        const res = await fetch("/api/public/recommend", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ recipientEmail, senderName: name.trim() }),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error((body as any)?.error ?? "Kunde inte skicka rekommendationen");
        }
      } else {
        const res = await create({ data: { recipientEmail } });
        await sendTransactionalEmail({
          templateName: "recommendation",
          recipientEmail: res.recipientEmail,
          idempotencyKey: `recommendation-${res.id}`,
          templateData: {
            senderName: res.senderName,
            ctaUrl: `${typeof window !== "undefined" ? window.location.origin : "https://byggliggaren.com"}/api/public/r/${res.token}`,
          },
        });
      }
      toast.success(`Rekommendation skickad till ${recipientEmail}`);
      setEmail("");
      setOpen(false);
    } catch (e: any) {
      toast.error(e?.message ?? "Kunde inte skicka rekommendationen");
    } finally {
      setSending(false);
    }
  }

  const triggerCls =
    variant === "ghost"
      ? `group inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent whitespace-nowrap ${className}`
      : `inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground ${className}`;

  return (
    <>
      <button onClick={() => setOpen(true)} className={triggerCls} aria-label="Rekommendera Byggliggaren">
        {variant === "ghost" ? (
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ThumbsUp className="h-3.5 w-3.5" />
          </span>
        ) : (
          <ThumbsUp className="h-4 w-4" />
        )}
        <span className={variant === "ghost" ? "" : "hidden sm:inline"}>{label}</span>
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
          <div className="space-y-3">
            {needsName && (
              <div className="space-y-1.5">
                <Label htmlFor="rec-name">Ditt namn (avsändare)</Label>
                <Input
                  id="rec-name"
                  autoComplete="name"
                  placeholder="För- och efternamn"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}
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
          </div>
          <DialogFooter className="pt-2 flex-col items-stretch gap-3">
            <CtaPill size="sm" onClick={handleSend} disabled={!valid || sending}>
              {sending && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Skicka rekommendation
            </CtaPill>
            <a
              href={REVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
            >
              <GoogleGLogo />
              Ge oss en recension på Google
            </a>
            <p className="text-center text-xs text-muted-foreground">
              Vi uppskattar det mycket – det hjälper oss att utveckla tjänsten.
            </p>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
