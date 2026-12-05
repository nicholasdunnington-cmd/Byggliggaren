import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

// Diskret lösenordsinloggning för konton som själva valt ett lösenord under Mitt konto.
// Skapar aldrig konton; mejllänk och Google är fortsatt huvudvägarna.
export function PasswordLogin({ english, defaultEmail, onSignedIn }: { english: boolean; defaultEmail: string; onSignedIn: () => void | Promise<unknown> }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <p className="mt-5 text-center">
        <button type="button" onClick={() => { setEmail(defaultEmail); setOpen(true); }} className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">
          {english ? "Sign in with password" : "Logga in med lösenord"}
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
      setError(english ? "Wrong email or password." : "Fel e-postadress eller lösenord.");
      return;
    }
    await onSignedIn();
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="mt-5 space-y-3 border-t border-border pt-4">
      <p className="text-xs text-muted-foreground">
        {english ? "For accounts that have chosen a password under My account." : "För konton som har valt ett lösenord under Mitt konto."}
      </p>
      <div className="space-y-1.5">
        <Label htmlFor="pw-login-email">{english ? "Email" : "E-post"}</Label>
        <Input id="pw-login-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="text-base" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pw-login-password">{english ? "Password" : "Lösenord"}</Label>
        <Input id="pw-login-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="text-base" />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" variant="outline" className="w-full" disabled={busy}>{english ? "Sign in" : "Logga in"}</Button>
    </form>
  );
}
