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

  return <div className={`ha-theme ek-app ek-native-login ${app.native ? "" : "ek-web-login"}`}><div className="ek-login-page">
    <main className={app.native ? "ek-login-main" : "mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-6"}>
      {app.native ? <div className="ek-login-brand">
        <img src="/entreprenadkoll-favicon.svg" alt="" width={1024} height={1024} fetchPriority="high" className="ek-login-symbol" />
        <p className="ek-login-name">Entreprenadkoll</p>
        <p className="ek-login-tagline">Ditt jobb. Kundens klartecken.</p>
      </div> : <Link to="/" aria-label="Entreprenadkoll – startsida" className="mb-6 self-start"><EkLogo /></Link>}
      <h1 className={app.native ? "sr-only" : "text-2xl font-semibold tracking-tight"}>Logga in</h1>
      {ref && <p className="mt-3 text-sm">Du har blivit tipsad om Entreprenadkoll. Skapa konto och prova tjänsten i 30 dagar.</p>}
      {claimError && <div role="alert" className="mt-3 text-sm"><p>Tipset kunde inte kopplas till kontot. Försök igen innan du fortsätter.</p><button type="button" className="ek-link" onClick={() => { setClaimError(false); void openJobs(); }}>Försök igen med tipset</button></div>}
      {!app.native && <p className="mt-2 text-sm leading-relaxed">Saknar du konto? Använd samma knappar – du registreras automatiskt och får 30 dagar att prova.</p>}
      <div className={`ek-login-actions space-y-3 ${app.native ? "" : "mt-5"}`}>
        <button type="button" className={`${PROVIDER_BUTTON} ek-login-google`} disabled={busy} onClick={() => { void onProvider("google"); }}><GoogleIcon /> Fortsätt med Google</button>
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
    {!app.native && <EkWebFooter />}
  </div></div>;
}

function GoogleIcon() {
  return <svg className="size-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden>
    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/>
    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/>
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
  </svg>;
}
