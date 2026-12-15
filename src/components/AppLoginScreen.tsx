import { Mail, Languages } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { QrScanButton } from "@/components/QrScanButton";
import { PasswordLogin } from "@/components/PasswordLogin";
import { LANGUAGES, type Lang } from "@/lib/checkin-i18n";
import type { LoginDict } from "@/lib/login-i18n";
import { workerDict } from "@/lib/worker-i18n";
import logo from "@/assets/logo.webp";
import { RestaurantBrand } from "@/components/personalloggen/RestaurantBrand";

/**
 * Inloggningen i appen (sparad på hemskärmen eller från App Store/Google Play), för Byggliggaren och Restaurangboken:
 * stämpling överst eftersom de flesta som öppnar appen ska checka in, därefter inloggning
 * för den som hanterar projekt eller verksamhet. Inga priser, säljtexter eller installationsknappar.
 * Restaurangboken får sin egen logga, sina färger och texter utan byggord; uppställningen är densamma.
 */
export function AppLoginScreen({
  brand = "byggliggaren", showApple = true, lang, setLang, t, showGoogle, loading, sent, email, setEmail, linkError,
  onApple, onGoogle, onMagicLink, onUseOtherEmail, onPasswordSignedIn,
}: {
  brand?: "byggliggaren" | "personalloggen";
  /** Apple visas först när sajtens adress är godkänd hos Apple. */
  showApple?: boolean;
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: LoginDict;
  /** Appskalet: Google tillåter inte sin inloggning i en inbäddad webbvy. Knappen visas där bara när appen kan öppna telefonens webbläsare. */
  showGoogle: boolean;
  loading: boolean;
  sent: boolean;
  email: string;
  setEmail: (value: string) => void;
  linkError: string | null;
  onApple: () => void;
  onGoogle: () => void;
  onMagicLink: (e: React.FormEvent) => void;
  onUseOtherEmail: () => void;
  onPasswordSignedIn: () => void | Promise<unknown>;
}) {
  const w = workerDict(lang);
  const restaurant = brand === "personalloggen";
  const providerButton = "h-12 w-full rounded-lg text-base font-medium active:scale-[0.98] transition-transform";
  return (
    <div data-site={brand} className={`app-login-screen ${restaurant ? "theme-loggen " : ""}flex min-h-dvh flex-col bg-background px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] ${restaurant ? "" : "pt-[max(1.25rem,env(safe-area-inset-top))] "}text-foreground`}>
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col">
        <header className={restaurant ? "-mx-5 flex items-center justify-between gap-3 bg-loggen-banner px-5 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-loggen-banner-foreground" : "flex items-center justify-between gap-3"}>
          {restaurant ? <span className="flex min-w-0 flex-1 items-center"><RestaurantBrand /></span> : <img src={logo} alt="Byggliggaren" className="h-9 w-auto rounded-md object-contain" />}
          <Select value={lang} onValueChange={(value) => setLang(value as Lang)}>
            <SelectTrigger aria-label="Språk / Language" className="h-10 w-auto shrink-0 gap-1.5 border-0 bg-transparent px-2 text-sm shadow-none focus:ring-0">
              <Languages className="h-4 w-4" aria-hidden="true" />
              <span className="font-medium uppercase">{lang}</span>
            </SelectTrigger>
            <SelectContent align="end">
              {LANGUAGES.map((language) => (
                <SelectItem key={language.code} value={language.code}>
                  <span className="mr-2">{language.flag}</span>{language.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </header>

        <section className="mt-8" aria-labelledby="app-login-site">
          <h1 id="app-login-site" className="text-xl font-semibold tracking-tight">{w.siteTitle}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {restaurant ? w.restaurantSiteBody : w.siteBody}
          </p>
          <QrScanButton
            className="mt-4 h-16! gap-3! rounded-xl! bg-success! text-base! font-semibold! text-success-foreground! hover:bg-success/90!"
            label={w.scanCta}
            dialogTitle={t.scanDialogTitle}
            aimHint={t.scanAimHint}
            cameraError={t.scanCameraError}
            noDetectorError={t.scanNoDetector}
            cameraInfo={t.scanCameraInfo}
            lang={lang}
          />
        </section>

        <section className="mt-8 border-t border-border pt-6" aria-labelledby="app-login-manage">
          <h2 id="app-login-manage" className="text-xl font-semibold tracking-tight">{restaurant ? w.restaurantManageTitle : w.manageTitle}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {restaurant ? w.restaurantManageBody : w.manageBody}
          </p>
          {linkError && <p role="alert" className="mt-3 text-sm text-destructive">{linkError}</p>}

          {sent ? (
            <div className="mt-4 rounded-lg border border-border bg-muted/50 p-4">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div className="min-w-0">
                  <p className="text-sm font-medium">{t.checkInbox}</p>
                  <p className="mt-1 break-words text-xs text-muted-foreground">{t.weSentTo(email)}</p>
                  <button type="button" onClick={onUseOtherEmail} className="mt-2 text-xs font-medium text-primary hover:underline">{t.useOtherEmail}</button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {/* Apples regler: svart knapp på ljus bakgrund, samma storlek som övriga, loggan läggs till när Apples originalfil finns. */}
              {showApple && <Button type="button" onClick={onApple} disabled={loading} className={`${providerButton} text-[20.64px] bg-black text-white hover:bg-black/85`}>
                {w.apple}
              </Button>}
              {showGoogle && (
                <Button type="button" variant="outline" onClick={onGoogle} disabled={loading} className={`${providerButton} text-[20.64px] gap-3 bg-background`}>
                  <GoogleMark />
                  {w.google}
                </Button>
              )}

              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
                <div className="relative flex justify-center"><span className="bg-background px-3 text-[11px] uppercase tracking-widest text-muted-foreground">{t.orEmail}</span></div>
              </div>

              <form onSubmit={onMagicLink} className="space-y-2">
                <Label htmlFor="app-login-email" className="text-xs text-muted-foreground">{t.email}</Label>
                <Input id="app-login-email" type="text" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.emailPlaceholder} className="h-12 bg-background text-base" />
                <Button type="submit" variant="outline" disabled={loading} className={`${providerButton} bg-background`}>
                  {loading ? t.sending : w.sendLink}
                </Button>
              </form>
              <PasswordLogin lang={lang} defaultEmail={email} onSignedIn={onPasswordSignedIn} />
            </div>
          )}
        </section>

        <footer className="mt-auto flex items-center justify-center gap-4 pt-8 text-xs text-muted-foreground">
          <Link to="/terms" className="hover:text-foreground hover:underline">{w.terms}</Link>
          <Link to="/gdpr" className="hover:text-foreground hover:underline">{w.privacy}</Link>
        </footer>
      </div>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.75h3.57c2.08-1.92 3.28-4.74 3.28-8.07z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.75c-.99.66-2.26 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.99 10.99 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.12A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.12V7.04H2.18A11 11 0 0 0 1 12c0 1.78.43 3.46 1.18 4.96l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.07.56 4.21 1.65l3.15-3.15C17.46 2.13 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.04l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  );
}
