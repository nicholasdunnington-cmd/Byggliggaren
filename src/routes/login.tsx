import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail, Check, ShieldCheck } from "lucide-react";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";
import { MarketingHeader } from "@/components/MarketingHeader";
import { toast } from "sonner";
import logoUrl from "@/assets/logo.jpeg";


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
    <div className="min-h-screen w-full bg-slate-50 flex flex-col">
      <MarketingHeader />
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-[380px] bg-white rounded-3xl shadow-xl shadow-slate-200/60 overflow-hidden flex flex-col border border-slate-100">
          {/* Brand */}
          <div className="pt-8 pb-6 px-6 text-center">
            <a href="/" className="inline-block mb-4">
              <img
                src={logoUrl}
                alt="Byggliggaren"
                className="h-14 w-14 rounded-xl object-cover shadow-md shadow-slate-200 mx-auto"
              />
            </a>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Logga in</h1>
            <p className="text-slate-500 text-sm mt-1">Elektronisk personalliggare</p>
          </div>

          {/* Trust banner */}
          <div className="px-6 space-y-4">
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex items-center gap-3">
              <div className="flex-shrink-0 w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-white" strokeWidth={2.5} />
              </div>
              <div>
                <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wider">Skatteverket-klar</p>
                <p className="text-[11px] text-emerald-700">100% förenlig med lagkraven</p>
              </div>
            </div>

            <ul className="space-y-2.5 px-1">
              <li className="flex items-center text-sm text-slate-600">
                <Check className="w-4 h-4 mr-2 text-emerald-500" strokeWidth={3} />
                Ingen ID06 krävs
              </li>
              <li className="flex items-center text-sm text-slate-600">
                <Check className="w-4 h-4 mr-2 text-emerald-500" strokeWidth={3} />
                249 kr/månad per projekt
              </li>
              <li className="flex items-center text-sm text-slate-600">
                <Check className="w-4 h-4 mr-2 text-emerald-500" strokeWidth={3} />
                <ProjectCounter label="aktiva projekt idag" />
              </li>
            </ul>
          </div>

          {/* Action */}
          <div className="p-6 mt-4 border-t border-slate-100 space-y-4">
            {sent ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-start gap-3">
                  <Mail className="h-5 w-5 text-emerald-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-slate-900 text-sm">Kolla din inkorg</p>
                    <p className="text-xs text-slate-600 mt-1">
                      Vi har skickat en länk till <strong>{email}</strong>.
                    </p>
                    <button
                      onClick={() => setSent(false)}
                      className="text-xs text-emerald-700 hover:underline mt-2 font-medium"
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
                  className="w-full flex items-center justify-center gap-3 bg-white border border-slate-200 h-12 rounded-xl text-slate-700 font-semibold text-sm hover:bg-slate-50 active:scale-[0.98] transition-all shadow-sm disabled:opacity-60"
                >
                  <GoogleIcon />
                  Logga in med Google
                </button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
                  <div className="relative flex justify-center"><span className="bg-white px-3 text-[11px] uppercase tracking-widest text-slate-400">eller</span></div>
                </div>

                <form onSubmit={onMagicLink} className="space-y-2">
                  <Label htmlFor="email" className="text-xs text-slate-600">E-post</Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="namn@foretag.se"
                    className="h-11"
                  />
                  <CtaPill type="submit" disabled={loading} className="w-full">
                    {loading ? "Skickar…" : "Skicka inloggningslänk"}
                  </CtaPill>
                </form>

                <p className="text-center text-[10px] text-slate-400 leading-relaxed uppercase tracking-widest">
                  Säker inloggning • GDPR-kompatibel
                </p>
              </>
            )}
          </div>
        </div>
      </div>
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
