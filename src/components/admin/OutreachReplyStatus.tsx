import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { checkOutreachReplies } from "@/lib/outreach.functions";
import { swedishDate } from "@/lib/lead-followups";

const db = supabase as any;
type Optout = { email: string; received_at: string | null; created_at: string; matched: string; leads_updated: number };

/** Läser nej tack-svar och visar vilka adresser som tagits bort från automatiska uppföljningar. */
export function OutreachReplyStatus({ onChanged }: { onChanged: () => void }) {
  const checkReplies = useServerFn(checkOutreachReplies);
  const [inbox, setInbox] = useState<{ state: "checking" | "done" | "off" | "error"; found: number; error?: string }>({ state: "checking", found: 0 });
  const [optouts, setOptouts] = useState<Optout[]>([]);

  const refresh = useCallback(async () => {
    setInbox((p) => ({ ...p, state: "checking" }));
    try {
      const r = await checkReplies();
      setInbox(!r.configured ? { state: "off", found: 0 } : r.ok ? { state: "done", found: r.declined.length } : { state: "error", found: r.declined.length, error: r.error ?? "" });
    } catch (e) { setInbox({ state: "error", found: 0, error: e instanceof Error ? e.message : "" }); }
    const { data } = await db.from("outreach_optouts").select("email,received_at,created_at,matched,leads_updated").order("created_at", { ascending: false }).limit(20);
    setOptouts(data ?? []);
    onChanged();
  }, [checkReplies, onChanged]);
  useEffect(() => { void refresh(); }, [refresh]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => void refresh()} disabled={inbox.state === "checking"}>
          {inbox.state === "checking" ? <Loader2 className="animate-spin" /> : <RefreshCw />} Kontrollera svar
        </Button>
        <p className="text-xs text-muted-foreground" data-testid="inbox-status">
          {inbox.state === "checking" ? "Läser nya svar i inkorgen…"
            : inbox.state === "off" ? "Inget e-postkonto är inlagt, så svar läses inte av automatiskt."
            : inbox.state === "error" ? `Inkorgen kunde inte läsas just nu${inbox.error ? ` (${inbox.error})` : ""}.`
            : inbox.found > 0 ? `Inkorgen är läst: ${inbox.found} ${inbox.found === 1 ? "nytt nej tack-svar" : "nya nej tack-svar"} har strukits och planerade mejl avbrutits.`
            : "Inkorgen är läst: inga nya nej tack-svar."}
        </p>
      </div>
      {optouts.length > 0 && (
        <details className="rounded-md border border-border px-3 py-2 text-sm">
          <summary className="cursor-pointer font-medium">Har svarat nej tack ({optouts.length})</summary>
          <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
            {optouts.map((o) => (
              <li key={o.email} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <span className="min-w-0 truncate"><span className="text-foreground">{o.email}</span> · ”{o.matched}”{o.leads_updated === 0 ? " · fanns inte i någon lista" : ""}</span>
                <span className="shrink-0">{swedishDate(o.received_at ?? o.created_at)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
