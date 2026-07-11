import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Check } from "lucide-react";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";
import { SwedishCityTicker } from "@/components/SwedishCityTicker";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { QrScanButton } from "@/components/QrScanButton";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Logga in eller registrera dig – Byggliggaren" },
      { name: "description", content: "Logga in eller skapa konto gratis för din digitala personalliggare." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/projekt" });
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) navigate({ to: "/projekt" });
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  async function onMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/projekt` },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    setSent(true);
  }

  async function onGoogle() {
    setLoading(true);
    // IMPORTANT: redirect_uri must be a same-origin PUBLIC URL (not a protected
    // route like /projekt). In an installed PWA the OAuth helper needs to land
    // back on the app origin so it can restore the session; onAuthStateChange
    // above then navigates to /projekt.
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setLoading(false);
      toast.error("Kunde inte logga in med Google.");
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />

      <main className="flex-1 mx-auto max-w-3xl w-full px-4 py-6 md:py-8">
        <div className="text-center">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">Logga in eller skapa konto</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Saknar du konto? Använd samma knappar nedan – du registreras automatiskt.
          </p>
          <ul className="mt-5 mx-auto max-w-fit flex flex-col items-start gap-1.5 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-success shrink-0" />
              <span>Möter Skatteverkets krav</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-success shrink-0" />
              <span>Inget ID06 behövs</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-success shrink-0" />
              <span>249 kr/månad per projekt</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-success shrink-0" />
              <span>Säg upp när du vill</span>
            </li>
          </ul>
          <div className="mt-5 flex flex-col items-center gap-1">
            <ProjectCounter label="pågående projekt på Byggliggaren" />
            <SwedishCityTicker />
          </div>
        </div>

        <div className="mt-6 max-w-md mx-auto">
          {sent ? (
            <div className="rounded-lg border border-border bg-muted/50 p-4">
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium text-foreground text-sm">Kolla din inkorg</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Vi har skickat en länk till <strong>{email}</strong>.
                  </p>
                  <button
                    onClick={() => setSent(false)}
                    className="text-xs text-primary hover:underline mt-2 font-medium"
                  >
                    Använd en annan e-post
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <QrScanButton />
                <p className="text-[11px] text-center text-muted-foreground">
                  För arbetare: skanna QR-koden på incheckningsskylten
                </p>
              </div>

              <div className="relative">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
                <div className="relative flex justify-center"><span className="bg-background px-3 text-[11px] uppercase tracking-widest text-muted-foreground">eller logga in</span></div>
              </div>

              <button
                type="button"
                onClick={onGoogle}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 bg-background border border-border h-12 rounded-lg text-foreground font-semibold text-sm hover:bg-muted active:scale-[0.98] transition-all shadow-sm disabled:opacity-60"
              >
                <GoogleIcon />
                Logga in med Google
              </button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
                <div className="relative flex justify-center"><span className="bg-background px-3 text-[11px] uppercase tracking-widest text-muted-foreground">eller e-post</span></div>
              </div>

              <form onSubmit={onMagicLink} className="space-y-2">
                <Label htmlFor="email" className="text-xs text-muted-foreground">E-post</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="namn@foretag.se"
                  className="h-11 bg-background"
                />
                <CtaPill type="submit" disabled={loading} className="w-full">
                  {loading ? "Skickar…" : "Skicka inloggningslänk"}
                </CtaPill>
              </form>
            </div>
          )}
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.75h3.57c2.08-1.92 3.28-4.74 3.28-8.07z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.75c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.99 10.99 0 0 0 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.12A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.12V7.04H2.18A11 11 0 0 0 1 12c0 1.78.43 3.46 1.18 4.96l3.66-2.84z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.07.56 4.21 1.65l3.15-3.15C17.46 2.13 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.04l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
    </svg>
  );
}

