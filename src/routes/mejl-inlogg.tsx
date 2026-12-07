import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { readAppMode } from "@/lib/app-mode";
import { mailLoginVerifyUrl, parseMailLogin } from "@/lib/app-links";
import logo from "@/assets/logo.webp";

/**
 * Inloggningslänken i Byggliggarens mejl pekar hit. Har telefonen appen öppnas sidan i appen och loggar in där.
 * I en vanlig webbläsare går sidan direkt vidare till samma inloggning som mejlet länkade till förut.
 */
export const Route = createFileRoute("/mejl-inlogg")({
  head: () => ({ meta: [
    { title: "Loggar in – Byggliggaren" },
    { name: "description", content: "Inloggning via länken i mejlet från Byggliggaren." },
    { property: "og:title", content: "Loggar in – Byggliggaren" },
    { property: "og:description", content: "Inloggning via länken i mejlet från Byggliggaren." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: MailLoginPage,
});

function MailLoginPage() {
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const login = parseMailLogin(window.location.search);
    if (!login) { setFailed(true); return; }
    if (!readAppMode().native) {
      window.location.replace(mailLoginVerifyUrl(import.meta.env.VITE_SUPABASE_URL, window.location.origin, login));
      return;
    }
    void (async () => {
      const { error } = await supabase.auth.verifyOtp({ token_hash: login.token, type: login.type });
      if (error) {
        // Länken kan redan ha lösts in av samma öppning; är personen inloggad går vi vidare ändå.
        const { data } = await supabase.auth.getSession();
        if (!data.session) { setFailed(true); return; }
      }
      window.location.replace(login.next);
    })().catch(() => setFailed(true));
  }, []);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background px-6 text-center text-foreground">
      <img src={logo} alt="Byggliggaren" className="h-10 w-auto rounded-md object-contain" />
      {failed ? (
        <>
          <h1 className="text-lg font-semibold">Länken fungerar inte längre</h1>
          <p role="alert" className="max-w-sm text-sm text-muted-foreground">
            Inloggningslänken är ogiltig eller har redan använts. Begär en ny länk och öppna det senaste mejlet.
          </p>
          <a href="/login" className="inline-flex h-12 items-center rounded-lg bg-primary px-6 text-base font-medium text-primary-foreground">
            Till inloggningen
          </a>
        </>
      ) : (
        <>
          <LoaderCircle className="h-7 w-7 animate-spin text-primary" aria-hidden="true" />
          <h1 className="text-base font-medium">Loggar in…</h1>
        </>
      )}
    </main>
  );
}
