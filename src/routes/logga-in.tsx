import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { EkLogo, EkWebFooter } from "@/components/entreprenadkoll/EkShell";
import { PasswordLogin } from "@/components/PasswordLogin";
import { ekHead, requireEntreprenadkollPage } from "@/lib/entreprenadkoll-pages";
import { useAppMode } from "@/lib/app-mode";
import { appBrowserLoginAvailable, startAppBrowserLogin } from "@/lib/app-browser-login";
import { appleSignInReady } from "@/lib/app-identity";
import appleWhite from "@/assets/apple-login-white.svg.asset.json";
import { useServerFn } from "@tanstack/react-start";
import { claimEkReferral } from "@/lib/ek-referrals.functions";

export const Route = createFileRoute("/logga-in")({
  // Sessionen finns bara i webbläsaren, som på övriga inloggade sidor.
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { ref?: string } => ({
    ...(typeof search["ref"] === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(search["ref"]) ? { ref: search["ref"] } : {}),
  }),
  head: () => {
    const head = ekHead("Logga in", "Logga in i Entreprenadkoll för att skapa jobb, skicka avtal och tillägg och samla fakturaunderlag.");
    return { ...head, meta: head.meta.map(meta => meta.name === "theme-color" ? { ...meta, content: "#ffc400" } : meta) };
  },
  beforeLoad: () => requireEntreprenadkollPage(),
  component: EkLoginPage,
});

type Provider = "google" | "apple";
const PROVIDER_NAME: Record<Provider, string> = { google: "Google", apple: "Apple" };
// Samma mått och textstorlek som inloggningsknapparna på övriga sajter.
const PROVIDER_BUTTON = "flex h-12 w-full items-center justify-center gap-3 rounded-lg text-[20.64px] font-medium transition-all active:scale-[0.98] disabled:opacity-60";

function EkLoginPage() {
  const navigate = useNavigate();
  const app = useAppMode();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [claimError, setClaimError] = useState(false);
  const { ref } = Route.useSearch();
  const claimReferral = useServerFn(claimEkReferral);

  const openJobs = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      if (ref) {
        try { await claimReferral({ data: { token: ref } }); }
        catch { setClaimError(true); return false; }
      }
      void navigate({ to: "/jobb", replace: true });
    }
    return Boolean(data.session);
  }, [navigate, ref, claimReferral]);

  useEffect(() => {
    void openJobs();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { if (session) window.setTimeout(() => { void openJobs(); }, 0); });
    return () => subscription.unsubscribe();
  }, [openJobs]);

  // Samma inloggning som övriga sajter: i appen går Google och Apple via telefonens egen webbläsare och tillbaka till appen.
  async function onProvider(provider: Provider) {
    const failed = () => { setBusy(false); toast.error(`Kunde inte logga in med ${PROVIDER_NAME[provider]}.`); };
    setBusy(true);
    if (app.native) {
      if (!appBrowserLoginAvailable()) { failed(); return; }
      window.setTimeout(() => setBusy(false), 3000);
      try { await startAppBrowserLogin(provider, window.location.origin); } catch { failed(); }
      return;
    }
    const release = window.setTimeout(() => setBusy(false), 20000);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/logga-in${ref ? `?ref=${encodeURIComponent(ref)}` : ""}` });
      if (result.error) { window.clearTimeout(release); failed(); return; }
      if (result.redirected) return;
      if (await openJobs()) window.clearTimeout(release);
    } catch {
      window.clearTimeout(release);
      failed();
    }
  }

  async function onEmail(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: `${window.location.origin}/logga-in${ref ? `?ref=${encodeURIComponent(ref)}` : ""}` } });
    setBusy(false);
    if (error) { toast.error("Kunde inte skicka inloggningslänken. Försök igen."); return; }
    setSent(true);
  }

  // Wait for the shell detection on this client-only route; never paint the web form inside the app first.
  if (!app.ready) return <div className="ha-theme ek-login-pending" aria-busy="true" aria-label="Öppnar Entreprenadkoll" />;

  return <div className={`ha-theme ek-app ${app.native ? "ek-native-login" : ""}`}><div className={app.native ? "ek-login-page" : "flex min-h-dvh flex-col bg-landing-hero text-landing-hero-foreground"}>
    <main className={app.native ? "ek-login-main" : "mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-6"}>
      {app.native ? <div className="ek-login-brand">
        <img src="/entreprenadkoll-favicon.svg" alt="" width={1024} height={1024} fetchPriority="high" className="ek-login-symbol" />
        <p className="ek-login-name">Entreprenadkoll</p>
        <p className="ek-login-tagline">Ditt jobb. Kundens klartecken.</p>
      </div> : <Link to="/" aria-label="Entreprenadkoll – startsida" className="mb-6 self-start"><EkLogo /></Link>}
      <h1 className={app.native ? "sr-only" : "text-2xl font-semibold tracking-tight"}>Logga in</h1>
      {ref && <p className="mt-3 text-sm">Du har blivit tipsad om Entreprenadkoll. Skapa konto och prova tjänsten i 30 dagar.</p>}
      {claimError && <div role="alert" className="mt-3 text-sm"><p>Tipset kunde inte kopplas till kontot. Försök igen innan du fortsätter.</p><button type="button" className="ek-link" onClick={() => { setClaimError(false); void openJobs(); }}>Försök igen med tipset</button></div>}
      {!app.native && <p className="mt-2 text-sm leading-relaxed text-landing-hero-muted">Saknar du konto? Använd samma knappar – du registreras automatiskt och får 30 dagar att prova.</p>}
      <div className={app.native ? "ek-login-actions space-y-3" : "mt-5 space-y-3 rounded-2xl bg-background p-5 text-foreground"}>
        <button type="button" className={`${PROVIDER_BUTTON} ${app.native ? "ek-login-google" : "bg-primary text-primary-foreground"}`} disabled={busy} onClick={() => { void onProvider("google"); }}><GoogleIcon /> Fortsätt med Google</button>
        {appleSignInReady("entreprenadkoll") && <button type="button" className={`${PROVIDER_BUTTON} gap-2 bg-apple-button text-apple-button-foreground`} disabled={busy} onClick={() => { void onProvider("apple"); }}><img src={appleWhite.url} alt="" className="h-12 w-auto shrink-0" /> Fortsätt med Apple</button>}
        {/* Mejllänken öppnas i telefonens webbläsare, inte i appen, så appen visar bara vägarna som leder tillbaka dit. */}
        {!app.native && <>
          <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />eller<span className="h-px flex-1 bg-border" /></div>
          {sent
            ? <p role="status" className="rounded-lg bg-muted p-4 text-sm leading-relaxed">Vi har skickat en inloggningslänk till <strong>{email.trim()}</strong>. Öppna mejlet på den här enheten och tryck på länken.</p>
            : <form onSubmit={onEmail} className="space-y-3">
                <label className="ek-field">E-post<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="namn@firma.se" /></label>
                <button type="submit" className="ha-secondary w-full" disabled={busy}><Mail size={18} /> Skicka inloggningslänk</button>
              </form>}
        </>}
        {!sent && <PasswordLogin lang="sv" defaultEmail={email} onSignedIn={openJobs} />}
      </div>
      {app.native && <p className="ek-login-note">Samma inloggning för nya och befintliga konton.</p>}
      <p className="mt-3 text-center text-xs leading-relaxed">Genom att skapa konto accepterar du <Link to="/terms" search={{ site: "entreprenadkoll" }} className="underline underline-offset-2">användarvillkoren</Link>. Läs vår <Link to="/gdpr" search={{ site: "entreprenadkoll" }} className="underline underline-offset-2">integritetspolicy</Link>.</p>
    </main>
    {!app.native && <EkWebFooter dark />}
  </div></div>;
}

function GoogleIcon() {
  return <svg className="size-5 shrink-0 rounded-full bg-white p-0.5" viewBox="0 0 24 24" aria-hidden>
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.75h3.57c2.08-1.92 3.28-4.74 3.28-8.07z"/>
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.75c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.99 10.99 0 0 0 12 23z"/>
    <path fill="#FBBC05" d="M5.84 14.12A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.12V7.04H2.18A11 11 0 0 0 1 12c0 1.78.43 3.46 1.18 4.96l3.66-2.84z"/>
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.07.56 4.21 1.65l3.15-3.15C17.46 2.13 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.04l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
  </svg>;
}
