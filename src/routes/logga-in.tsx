import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { EkLogo } from "@/components/entreprenadkoll/EkShell";
import { ekHead, requireEntreprenadkollPage } from "@/lib/entreprenadkoll-pages";

export const Route = createFileRoute("/logga-in")({
  // Sessionen finns bara i webbläsaren, som på övriga inloggade sidor.
  ssr: false,
  head: () => ekHead("Logga in", "Logga in i Entreprenadkoll för att skapa jobb, skicka avtal och tillägg och samla fakturaunderlag."),
  beforeLoad: () => requireEntreprenadkollPage(),
  component: EkLoginPage,
});

function EkLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const open = () => { void navigate({ to: "/jobb", replace: true }); };
    void supabase.auth.getSession().then(({ data }) => { if (data.session) open(); });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { if (session) open(); });
    return () => subscription.unsubscribe();
  }, [navigate]);

  async function onGoogle() {
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: `${window.location.origin}/logga-in` });
      if (result.error) { toast.error("Kunde inte logga in med Google."); setBusy(false); return; }
      if (result.redirected) return;
    } catch {
      toast.error("Kunde inte logga in med Google.");
    }
    setBusy(false);
  }

  async function onEmail(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${window.location.origin}/logga-in` } });
    setBusy(false);
    if (error) { toast.error("Kunde inte skicka inloggningslänken. Försök igen."); return; }
    setSent(true);
  }

  return <div className="ha-theme ek-app"><div className="flex min-h-screen flex-col bg-landing-hero text-landing-hero-foreground">
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-8">
      <Link to="/" aria-label="Entreprenadkoll – startsida" className="mb-7 self-start"><EkLogo /></Link>
      <h1 className="text-2xl font-semibold tracking-tight">Logga in</h1>
      <p className="mt-2 text-sm leading-relaxed text-landing-hero-muted">Saknar du konto? Använd samma knappar – du registreras automatiskt.</p>
      <div className="mt-6 space-y-4 rounded-2xl bg-background p-5 text-foreground">
        <button type="button" className="ha-primary w-full" disabled={busy} onClick={() => { void onGoogle(); }}>Fortsätt med Google</button>
        <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />eller<span className="h-px flex-1 bg-border" /></div>
        {sent
          ? <p role="status" className="rounded-lg bg-muted p-4 text-sm leading-relaxed">Vi har skickat en inloggningslänk till <strong>{email.trim()}</strong>. Öppna mejlet på den här enheten och tryck på länken.</p>
          : <form onSubmit={onEmail} className="space-y-3">
              <label className="ek-field">E-post<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="namn@firma.se" /></label>
              <button type="submit" className="ha-secondary w-full" disabled={busy}><Mail size={18} /> Skicka inloggningslänk</button>
            </form>}
      </div>
      <p className="mt-5 text-xs leading-relaxed text-landing-hero-muted">Entreprenadkoll är under uppbyggnad. Det du lägger in nu sparas på ditt konto.</p>
    </main>
  </div></div>;
}
