import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Check, ShieldCheck, ArrowRight } from "lucide-react";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Logga in – Byggliggaren" },
      { name: "description", content: "Logga in eller skapa konto för din digitala personalliggare." },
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
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: `${window.location.origin}/projekt`,
    });
    if (result.error) {
      setLoading(false);
      toast.error("Kunde inte logga in med Google.");
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />

      <main className="flex-1 px-4 py-6 md:py-10">
        <div className="mx-auto max-w-6xl grid md:grid-cols-2 gap-6 md:gap-10 items-start">
          {/* Left: value + steps */}
          <div className="space-y-6">
            <div className="border border-border rounded-lg bg-card p-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="flex-shrink-0 w-8 h-8 bg-primary rounded-md flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-primary-foreground" strokeWidth={2.5} />
                </div>
                <p className="text-sm font-semibold text-foreground uppercase tracking-wide">Skatteverket-klar</p>
              </div>
              <p className="text-sm text-muted-foreground">
                Byggliggaren uppfyller Skatteverkets krav på elektronisk personalliggare. Ingen ID06 eller separat app behövs.
              </p>
            </div>

            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
                Så startar du ditt projekt
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Tre enkla steg mellan dig och en färdig personalliggare.
              </p>
            </div>

            <ol className="space-y-4">
              <Step number={1} title="Logga in med Google eller e-post">
                Skapa ditt konto på under en minut. Inga långa avtal eller dolda avgifter.
              </Step>
              <Step number={2} title="Skapa projekt och skriv ut QR-kod">
                Ange projektnamn, företag och personer. Sätt upp QR-koden vid entrén eller kontoret.
              </Step>
              <Step number={3} title="Hantverkare checkar in med mobilen">
                Varje besökare skannar koden och fyller i namn och företag. Klart.
              </Step>
            </ol>

            <div className="flex items-center gap-3 text-sm text-muted-foreground">
              <Check className="h-4 w-4 text-success shrink-0" />
              <span>249 kr/månad per projekt</span>
              <span className="text-border">|</span>
              <Check className="h-4 w-4 text-success shrink-0" />
              <span>Säg upp när du vill</span>
            </div>
            <div className="pt-1">
              <ProjectCounter />
            </div>
          </div>

          {/* Right: login card */}
          <div className="border border-border rounded-lg bg-card p-6 md:p-8">
            <h2 className="text-xl font-bold text-foreground tracking-tight">Logga in</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Välj hur du vill logga in för att komma igång.
            </p>

            <div className="mt-6 space-y-4">
              {sent ? (
                <div className="rounded-lg border border-border bg-muted p-4">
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
                <>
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
                    <div className="relative flex justify-center"><span className="bg-card px-3 text-[11px] uppercase tracking-widest text-muted-foreground">eller</span></div>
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
                </>
              )}
            </div>

            <p className="mt-6 text-center text-[11px] text-muted-foreground leading-relaxed uppercase tracking-widest">
              Säker inloggning • GDPR-kompatibel
            </p>
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-4">
      <div className="flex-shrink-0 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold">
        {number}
      </div>
      <div>
        <h3 className="font-medium text-sm text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground leading-snug">{children}</p>
      </div>
    </li>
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
