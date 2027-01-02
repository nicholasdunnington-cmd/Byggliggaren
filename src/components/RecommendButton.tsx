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
import { workerPagesDict } from "@/lib/worker-pages-i18n";

type Props = {
  /** "link" = header text link (default), "ghost" = bordered pill button */
  variant?: "link" | "ghost";
  label?: string;
  className?: string;
  /** Language chosen on the check-in page; Swedish elsewhere. */
  lang?: string;
};

export function RecommendButton({ variant = "link", label = "Rekommendera", className = "", lang = "sv" }: Props) {
  const t = workerPagesDict(lang);
  // The server's own reason is Swedish; other languages get the translated message.
  const reason = (message: unknown) => (lang === "sv" && typeof message === "string" && message ? message : t.recFailed);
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
          throw new Error(reason((body as any)?.error));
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
      toast.success(t.recSent.replace("{email}", recipientEmail));
      setEmail("");
      setOpen(false);
    } catch (e: any) {
      toast.error(reason(e?.message));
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
      <button onClick={() => setOpen(true)} className={triggerCls} aria-label={t.recommend}>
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
            <DialogTitle>{t.recommend}</DialogTitle>
            <DialogDescription>
              {t.recBody}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {needsName && (
              <div className="space-y-1.5">
                <Label htmlFor="rec-name">{t.recName}</Label>
                <Input
                  id="rec-name"
                  autoComplete="name"
                  placeholder={t.recNameHint}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="rec-email">{t.recEmail}</Label>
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
              {t.recSend}
            </CtaPill>
            <a
              href={REVIEW_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
            >
              <GoogleGLogo />
              {t.recReview}
            </a>
            <p className="text-center text-xs text-muted-foreground">
              {t.recThanks}
            </p>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function GoogleGLogo() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
    >
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}
