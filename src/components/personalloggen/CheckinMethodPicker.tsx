import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Smartphone, Tablet, TabletSmartphone } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { CHECKIN_METHODS, projectCheckinMethod, type CheckinMethod } from "@/lib/checkin-method";

const ICONS: Record<CheckinMethod, typeof Tablet> = { both: TabletSmartphone, kiosk: Tablet, mobile: Smartphone };

/** Inställningar → Funktioner: chefen väljer om personalen checkar in på surfplatta, i egen mobil eller båda. */
export function CheckinMethodPicker({ projectId, project }: { projectId: string; project: { site_brand?: string | null; checkin_method?: string | null } }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<CheckinMethod | null>(null);
  const current = projectCheckinMethod(project);

  async function choose(value: CheckinMethod) {
    if (busy || value === current) return;
    setBusy(value);
    try {
      const { data, error } = await supabase.from("projects").update({ checkin_method: value }).eq("id", projectId).select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Bara verksamhetens ägare kan ändra hur personalen checkar in.");
      await qc.invalidateQueries({ queryKey: ["project", projectId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Kunde inte spara valet");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="space-y-2" aria-labelledby="checkin-method-title">
      <div>
        <h3 id="checkin-method-title" className="text-base font-semibold">Så checkar personalen in</h3>
        <p className="mt-1 text-sm text-muted-foreground">Välj om in- och utcheckning sker på en gemensam surfplatta, i den egna mobilen eller båda.</p>
      </div>
      <div role="radiogroup" aria-labelledby="checkin-method-title" className="grid gap-2">
        {CHECKIN_METHODS.map((m) => {
          const on = m.value === current;
          const Icon = ICONS[m.value];
          return (
            <button
              key={m.value}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={busy !== null}
              onClick={() => choose(m.value)}
              className={"grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-md border p-3 text-left transition-colors disabled:opacity-70 " + (on ? "border-primary bg-primary/5" : "border-border bg-background hover:bg-muted/50")}
            >
              <span className={"flex h-8 w-8 shrink-0 items-center justify-center rounded-full " + (on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                {busy === m.value ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{m.title}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{m.text}</span>
              </span>
              <span aria-hidden="true" className={"flex h-4 w-4 shrink-0 items-center justify-center rounded-full border " + (on ? "border-primary" : "border-muted-foreground/40")}>
                {on && <span className="h-2 w-2 rounded-full bg-primary" />}
              </span>
            </button>
          );
        })}
      </div>
      {current !== "mobile" && <p className="text-xs text-muted-foreground">Stämpelklockan öppnar du på surfplattan från Översikt, under QR-koden, medan du är inloggad.</p>}
    </section>
  );
}
