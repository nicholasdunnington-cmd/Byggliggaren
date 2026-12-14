import { useId, useState } from "react";
import { Mail } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { trackRegistrationIntent } from "@/lib/gtag";
import { emailLoginRedirect } from "@/lib/login-callback";
import type { SiteBrand } from "@/lib/site-brand";

// Shared direct entry; the caller supplies the brand and its scoped theme.
export function QuickStartSignup({ compact = false, brand = "byggliggaren", defaultEmail = "", onStart }: { compact?: boolean; brand?: SiteBrand; defaultEmail?: string; onStart?: () => void }) {
  const isConstruction = brand === "byggliggaren";
  const startLabel = isConstruction ? "Skapa projekt" : "Kom igång";
  const emailId = useId();
  const [email, setEmail] = useState(defaultEmail);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function onEmail(e: React.FormEvent) {
    onStart?.();
    e.preventDefault();
    const value = email.trim();
    if (!value) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: value,
      options: { emailRedirectTo: emailLoginRedirect(window.location.origin, brand, false) },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    trackRegistrationIntent("email_link");
    setSent(true);
  }

  async function onGoogle() {
    onStart?.();
    setLoading(true);
    const release = window.setTimeout(() => setLoading(false), 20000);
    await trackRegistrationIntent("google");
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: brand === "personalloggen" ? `${window.location.origin}/login` : window.location.origin });
      if (result.error) {
        window.clearTimeout(release);
        setLoading(false);
        toast.error("Kunde inte logga in med Google.");
      }
    } catch {
      window.clearTimeout(release);
      setLoading(false);
      toast.error("Kunde inte logga in med Google.");
    }
  }

  if (sent) {
    return (
      <div className={compact ? "flex items-start gap-3" : "mt-3 flex items-start gap-3 rounded-lg border border-border bg-card px-4 py-3"}>
        <Mail className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-foreground">Kolla inkorgen</p>
          <p className="text-muted-foreground break-words">Vi skickade en inloggningslänk till {email.trim()}.</p>
          <Button variant="link" type="button" onClick={() => setSent(false)} className="mt-1 h-auto p-0 text-xs font-medium text-primary hover:underline">
            Använd en annan e-post
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={compact ? "space-y-2" : "mt-3 space-y-2.5"}>
      <form onSubmit={onEmail} className={compact ? "flex gap-2" : "flex flex-col gap-2 sm:flex-row"}>
        <label htmlFor={emailId} className="sr-only">E-postadress</label>
        <Input
          id={emailId}
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Din e-postadress"
          className={`${compact ? "h-10" : "h-11"} min-w-0 flex-1 rounded-lg bg-background text-base`}
        />
        <Button
          type="submit"
          disabled={loading}
          className={`${compact ? "h-10 pl-1.5 pr-4" : "h-11 pl-2 pr-5"} ${isConstruction ? "cta-start activate-pulse-self" : ""} inline-flex shrink-0 items-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-sm transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60`}
        >
          <span className={`inline-flex ${compact ? "h-7 w-7" : "h-8 w-8"} shrink-0 items-center justify-center rounded-full bg-primary-foreground/15`}>
            <Mail className="h-3.5 w-3.5" aria-hidden />
          </span>
          {loading ? "Skickar…" : startLabel}
        </Button>
      </form>
      {!compact && (
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />eller<span className="h-px flex-1 bg-border" />
        </div>
      )}
      <Button
        variant="outline"
        type="button"
        onClick={onGoogle}
        disabled={loading}
        className={`flex ${compact ? "h-10" : "h-11"} w-full items-center justify-center gap-2.5 rounded-lg border border-border bg-background text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-60`}
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.75h3.57c2.08-1.92 3.28-4.74 3.28-8.07z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.75c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.99 10.99 0 0 0 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.12A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.12V7.04H2.18A11 11 0 0 0 1 12c0 1.78.43 3.46 1.18 4.96l3.66-2.84z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.07.56 4.21 1.65l3.15-3.15C17.46 2.13 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.04l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
        </svg>
        {isConstruction ? (compact ? "Eller skapa projekt med Google" : "Skapa projekt med Google") : "Fortsätt med Google"}
      </Button>
      {!compact && (
        <p className="text-center text-xs text-muted-foreground">
          Inga kortuppgifter krävs för att komma igång · Klar på under 1 minut
        </p>
      )}
    </div>
  );
}
