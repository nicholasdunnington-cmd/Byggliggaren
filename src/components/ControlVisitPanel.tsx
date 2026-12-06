import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { setControlPhone } from "@/lib/control-access.functions";
import { CONTROL_UNLOCK_HOURS, controlState, controlStateLabel } from "@/lib/control-access";
import { formatDateTime } from "@/lib/presence";

/** Projektets inställning och logg för Skatteverkets kontrollbesök (endast Byggliggaren). */
export function ControlVisitPanel({ projectId, phone }: { projectId: string; phone: string | null }) {
  const qc = useQueryClient();
  const save = useServerFn(setControlPhone);
  const [value, setValue] = useState(phone ?? "");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setValue(phone ?? ""); }, [phone]);
  const { data: requests } = useQuery({
    queryKey: ["control-requests", projectId],
    queryFn: async () => {
      const { data, error } = await supabase.from("control_access_requests")
        .select("id, requester_note, status, created_at, decided_via, expires_at, view_count").eq("project_id", projectId).order("created_at", { ascending: false }).limit(20);
      if (error) return [];
      return data;
    },
    refetchInterval: 30000,
  });

  async function onSave() {
    setBusy(true);
    try {
      const res = await save({ data: { projectId, phone: value } });
      if (!res.ok) { toast.error(res.error); return; }
      setValue(res.phone ?? "");
      await qc.invalidateQueries({ queryKey: ["project", projectId] });
      toast.success(res.phone ? "Numret är sparat" : "Numret är borttaget");
    } catch { toast.error("Numret kunde inte sparas"); } finally { setBusy(false); }
  }

  return (
    <section className="rounded-md border border-border bg-card p-5">
      <h3 className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Kontrollbesök utan ansvarig på plats</h3>
      <p className="text-sm text-muted-foreground">På incheckningssidan finns länken ”Skatteverket / Kontrollbesök”. Kontrollanten begär åtkomst, du och projektets administratörer får mejl och notis, och efter ett tryck visas personalliggaren i {CONTROL_UNLOCK_HOURS} timmar på kontrollantens mobil. Utan upplåsning visas inga namn eller personnummer.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0"><Label htmlFor="control-phone">Mobilnummer till ansvarig <span className="font-normal text-muted-foreground">(valfritt)</span></Label>
          <Input id="control-phone" className="mt-1" inputMode="tel" autoComplete="tel" maxLength={30} value={value} onChange={(e) => setValue(e.target.value)} placeholder="070-123 45 67" /></div>
        <Button variant="outline" disabled={busy || value === (phone ?? "")} onClick={() => void onSave()}>Spara</Button>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Med ett nummer kan kontrollanten skicka ett färdigt sms till dig från sin egen mobil. Numret visas för den som begär åtkomst via skylten.</p>
      <h4 className="mt-5 text-sm font-semibold">Logg</h4>
      <ul className="mt-2 divide-y divide-border text-sm">
        {(requests ?? []).map((r) => { const state = controlState(r); return <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
          <div className="min-w-0"><p className="truncate">{formatDateTime(r.created_at)} · {controlStateLabel(state)}{r.view_count > 0 ? " · visad" : ""}</p><p className="truncate text-xs text-muted-foreground">{r.requester_note || "Handläggare inte angiven"}{r.decided_via ? ` · besvarad via ${r.decided_via === "email" ? "mejl" : "inloggning"}` : ""}</p></div>
          {(state === "pending" || state === "approved") && <Button asChild size="sm" variant="outline"><Link to="/k/$id" params={{ id: r.id }}>{state === "pending" ? "Svara" : "Visa"}</Link></Button>}
        </li>; })}
        {!requests?.length && <li className="py-2 text-muted-foreground">Ingen har begärt åtkomst via skylten.</li>}
      </ul>
    </section>
  );
}
