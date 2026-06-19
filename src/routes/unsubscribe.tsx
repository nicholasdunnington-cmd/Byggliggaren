import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";

export const Route = createFileRoute("/unsubscribe")({
  component: UnsubscribePage,
  head: () => ({
    meta: [
      { title: "Avregistrera e-post – Byggliggaren" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
});

type State =
  | { kind: "loading" }
  | { kind: "valid" }
  | { kind: "already" }
  | { kind: "invalid" }
  | { kind: "submitting" }
  | { kind: "success" }
  | { kind: "error"; message: string };

function UnsubscribePage() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("token");
    if (!t) {
      setState({ kind: "invalid" });
      return;
    }
    setToken(t);
    fetch(`/email/unsubscribe?token=${encodeURIComponent(t)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.valid) setState({ kind: "valid" });
        else if (data.reason === "already_unsubscribed") setState({ kind: "already" });
        else setState({ kind: "invalid" });
      })
      .catch(() => setState({ kind: "invalid" }));
  }, []);

  const confirm = async () => {
    if (!token) return;
    setState({ kind: "submitting" });
    try {
      const res = await fetch("/email/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (data.success) setState({ kind: "success" });
      else if (data.reason === "already_unsubscribed") setState({ kind: "already" });
      else setState({ kind: "error", message: data.error || "Något gick fel" });
    } catch (e) {
      setState({ kind: "error", message: "Nätverksfel — försök igen" });
    }
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-card border border-border rounded-2xl shadow-sm p-8">
        <h1 className="text-2xl font-semibold text-foreground mb-3">
          Avregistrera e-post
        </h1>

        {state.kind === "loading" && (
          <p className="text-muted-foreground">Kontrollerar din länk…</p>
        )}

        {state.kind === "valid" && (
          <>
            <p className="text-muted-foreground mb-6">
              Klicka nedan så slutar vi skicka mejl till denna adress från Byggliggaren.
            </p>
            <button
              onClick={confirm}
              className="w-full rounded-lg bg-primary text-primary-foreground font-semibold py-3 hover:opacity-90 transition"
            >
              Avregistrera mig
            </button>
          </>
        )}

        {state.kind === "submitting" && (
          <p className="text-muted-foreground">Avregistrerar…</p>
        )}

        {state.kind === "success" && (
          <>
            <p className="text-foreground mb-2">✅ Klart!</p>
            <p className="text-muted-foreground">
              Du kommer inte längre få e-post från oss. Vi är ledsna att se dig gå.
            </p>
          </>
        )}

        {state.kind === "already" && (
          <p className="text-muted-foreground">
            Den här adressen är redan avregistrerad. Inget mer behöver göras.
          </p>
        )}

        {state.kind === "invalid" && (
          <p className="text-muted-foreground">
            Länken är ogiltig eller har gått ut. Kontakta oss om du behöver hjälp.
          </p>
        )}

        {state.kind === "error" && (
          <p className="text-destructive">{state.message}</p>
        )}

        <div className="mt-8 pt-6 border-t border-border text-sm">
          <Link to="/" className="text-primary hover:underline">
            ← Tillbaka till Byggliggaren
          </Link>
        </div>
      </div>
    </main>
  );
}
