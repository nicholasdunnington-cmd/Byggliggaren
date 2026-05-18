import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { toast } from "sonner";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Logga in – Personalliggare" },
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

  // If already signed in, send straight to project list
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
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center">
          <Link to="/" className="flex items-center gap-2 text-foreground">
            <ArrowLeft className="h-4 w-4" />
            <HardHat className="h-5 w-5 text-primary" />
            <span className="font-semibold tracking-tight">Personalliggare</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold tracking-tight">Logga in</h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Ny här? Skapa ett konto med samma formulär – inget extra steg.
          </p>

          {sent ? (
            <div className="mt-8 border border-border rounded-md p-5 bg-card">
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <p className="font-medium">Kolla din inkorg</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Vi har skickat en inloggningslänk till <strong>{email}</strong>. Klicka på länken för att logga in.
                  </p>
                  <button
                    onClick={() => setSent(false)}
                    className="text-sm text-primary hover:underline mt-3"
                  >
                    Använd en annan e-post
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <form onSubmit={onMagicLink} className="mt-8 space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="email">E-post</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="namn@foretag.se"
                  />
                </div>
                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? "Skickar…" : "Skicka inloggningslänk"}
                </Button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground">eller</span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={onGoogle}
                disabled={loading}
                className="w-full"
              >
                <GoogleIcon /> Fortsätt med Google
              </Button>

              <p className="text-xs text-muted-foreground mt-6 text-center">
                Genom att fortsätta godkänner du våra villkor.
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 mr-1" viewBox="0 0 24 24" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.75h3.57c2.08-1.92 3.28-4.74 3.28-8.07z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.75c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.99 10.99 0 0 0 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.12A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.12V7.04H2.18A11 11 0 0 0 1 12c0 1.78.43 3.46 1.18 4.96l3.66-2.84z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.07.56 4.21 1.65l3.15-3.15C17.46 2.13 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.04l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
    </svg>
  );
}
