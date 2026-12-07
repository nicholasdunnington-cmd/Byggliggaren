import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { Lang } from "@/lib/checkin-i18n";
import { LOGIN_DICTS } from "@/lib/login-i18n";
import { workerDict } from "@/lib/worker-i18n";

// Diskret lösenordsinloggning för konton som själva valt ett lösenord under Mitt konto.
// Skapar aldrig konton; mejllänk och Google är fortsatt huvudvägarna.
export function PasswordLogin({ lang, defaultEmail, onSignedIn }: { lang: Lang; defaultEmail: string; onSignedIn: () => void | Promise<unknown> }) {
  const w = workerDict(lang);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <p className="mt-5 text-center">
        <button type="button" onClick={() => { setEmail(defaultEmail); setOpen(true); }} className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">
          {w.pwOpen}
        </button>
      </p>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setBusy(true);
    setError(null);
    const { error: failure } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (failure) {
      setBusy(false);
      setError(w.pwWrong);
      return;
    }
    await onSignedIn();
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="mt-5 space-y-3 border-t border-border pt-4">
      <p className="text-xs text-muted-foreground">
        {w.pwHint}
      </p>
      <div className="space-y-1.5">
        <Label htmlFor="pw-login-email">{LOGIN_DICTS[lang].email}</Label>
        <Input id="pw-login-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="text-base" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pw-login-password">{w.password}</Label>
        <Input id="pw-login-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="text-base" />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" variant="outline" className="w-full" disabled={busy}>{w.signIn}</Button>
    </form>
  );
}
