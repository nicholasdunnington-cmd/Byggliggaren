import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Loader2, ShieldCheck, ShieldX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { answerControlRequest, answerControlRequestAsAdmin, getControlApproval, getControlApprovalAsAdmin, createControlPin } from "@/lib/control-access.functions";
import { CONTROL_UNLOCK_HOURS } from "@/lib/control-access";
import { formatDateTime, formatTime } from "@/lib/presence";
import logo from "@/assets/logo.webp";
import { useAppMode } from "@/lib/app-mode";

export const Route = createFileRoute("/k/$id")({
  validateSearch: (search: Record<string, unknown>): { c?: string } => {
    const code = search["c"];
    return typeof code === "string" && /^[a-f0-9]{64}$/.test(code) ? { c: code } : {};
  },
  head: () => ({
    meta: [
      { title: "Lås upp personalliggaren vid kontrollbesök | Byggliggaren" },
      { name: "description", content: "Godkänn eller neka en begäran om att se projektets personalliggare vid kontrollbesök." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Kontrollbesök | Byggliggaren" },
      { property: "og:description", content: "Godkänn eller neka en begäran om att se projektets personalliggare." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ControlApproval,
});

function ControlApproval() {
  const nativeApp = useAppMode().native;
  const makePin = useServerFn(createControlPin);
  const [pin, setPin] = useState<string | null>(null);
  const { id } = Route.useParams();
  const { c: code } = Route.useSearch();
  const qc = useQueryClient();
  const byCode = useServerFn(getControlApproval);
  const asAdmin = useServerFn(getControlApprovalAsAdmin);
  const answerByCode = useServerFn(answerControlRequest);
  const answerAsAdmin = useServerFn(answerControlRequestAsAdmin);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => setSignedIn(!!session));
    return () => subscription.unsubscribe();
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ["control-approval", id, code ?? null, signedIn],
    enabled: signedIn !== null,
    queryFn: async () => {
      if (code) { const res = await byCode({ data: { requestId: id, code } }); if (res.allowed) return res; }
      if (signedIn) return asAdmin({ data: { requestId: id } });
      return { allowed: false as const };
    },
    refetchInterval: 30000,
  });

  async function answer(decision: "approve" | "deny" | "close") {
    setBusy(decision);
    try {
      const res = code && decision !== "close" ? await answerByCode({ data: { requestId: id, code, decision } }) : await answerAsAdmin({ data: { requestId: id, decision } });
      if (!res.ok) toast.error(res.error);
      await qc.invalidateQueries({ queryKey: ["control-approval", id] });
    } catch { toast.error("Svaret kunde inte sparas. Försök igen."); }
    finally { setBusy(null); }
  }

  async function onPin() {
    setBusy("pin");
    try {
      const result = await makePin({ data: { requestId: id } });
      if (result.ok) setPin(result.pin); else toast.error(result.error);
    } catch { toast.error("PIN-koden kunde inte skapas. Försök igen."); }
    finally { setBusy(null); }
  }

  return (
    <main className="min-h-dvh bg-background px-4 py-6 text-foreground">
      <div className="mx-auto w-full max-w-md">
        <img src={logo} alt="Byggliggaren" className="h-9 w-auto rounded-md object-contain" />
        <h1 className="mt-5 text-2xl font-bold tracking-tight">Kontrollbesök</h1>
        {(isLoading || signedIn === null) && <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Laddar…</p>}

        {data && !data.allowed && (
          <section className="mt-5 rounded-lg border border-border bg-card p-4">
            {signedIn ? <p className="text-sm">Du är inloggad med ett konto som inte är ägare eller administratör i projektet, eller så finns begäran inte kvar.</p> : <>
              <p className="text-sm">Logga in som projektets ägare eller administratör för att låsa upp personalliggaren. Öppna sedan den här länken igen.</p>
              <Button asChild className="mt-4 h-12 w-full text-base"><Link to="/login">Logga in</Link></Button>
              <p className="mt-3 text-xs text-muted-foreground">Du har också fått ett mejl från Byggliggaren där du kan låsa upp utan att logga in.</p>
            </>}
          </section>
        )}

        {data?.allowed && (
          <section className="mt-5 rounded-lg border border-border bg-card p-4">
            <p className="text-base font-semibold">{data.projectName}</p>
            {data.address && <p className="text-sm text-muted-foreground">{data.address}</p>}
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Begärd</dt><dd>{formatDateTime(data.createdAt)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Uppgiven handläggare</dt><dd className="min-w-0 truncate">{data.note || "Inte angiven"}</dd></div>
            </dl>

            {data.state === "pending" && <>
              <p className="mt-4 text-sm text-muted-foreground">Någon har skannat projektets QR-skylt och begär att få se personalliggaren med namn och personnummer. Lås bara upp om du vet att Skatteverket är på plats – ring gärna arbetsplatsen först.</p>
              <Button className="mt-4 h-12 w-full text-base" disabled={busy !== null} onClick={() => void answer("approve")}>{busy === "approve" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}Lås upp i {CONTROL_UNLOCK_HOURS} timmar</Button>
              <Button variant="outline" className="mt-2 h-11 w-full" disabled={busy !== null} onClick={() => void answer("deny")}><ShieldX className="h-4 w-4" />Neka</Button>
              {nativeApp && signedIn && <div className="mt-4 border-t border-border pt-4">
                <Button variant="outline" className="h-11 w-full" disabled={busy !== null} onClick={() => void onPin()}>{busy === "pin" && <Loader2 className="h-4 w-4 animate-spin" />}Skapa tillfällig PIN</Button>
                {pin && <div role="status" className="mt-3 text-center"><p className="text-3xl font-semibold tabular-nums">{pin}</p><p className="mt-1 text-xs text-muted-foreground">Läs upp koden för kontrollanten. Gäller i 10 minuter, en gång.</p></div>}
              </div>}
            </>}
            {data.state === "approved" && <>
              <p className="mt-4 flex items-start gap-2 rounded-md border border-success/30 bg-success/10 px-3 py-2 text-sm"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" /><span>Personalliggaren är upplåst{data.expiresAt ? ` till kl. ${formatTime(data.expiresAt)}` : ""} på den mobil som begärde åtkomst{data.viewed ? " och har visats" : ""}. Den stängs sedan av sig själv.</span></p>
              {signedIn && <Button variant="outline" className="mt-3 h-11 w-full" disabled={busy !== null} onClick={() => void answer("close")}>Stäng åtkomsten nu</Button>}
            </>}
            {data.state === "denied" && <p className="mt-4 text-sm">Begäran är nekad. Personalliggaren är fortfarande låst.</p>}
            {data.state === "expired" && <p className="mt-4 text-sm">Åtkomsten är avslutad. Personalliggaren är låst igen.</p>}
            <p className="mt-4 text-xs text-muted-foreground">Händelsen sparas i projektets logg under Kontroll.</p>
          </section>
        )}
      </div>
    </main>
  );
}
