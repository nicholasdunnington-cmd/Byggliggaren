import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BellRing } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { REMINDER_TIME_OPTIONS, reminderTimeFor } from "@/lib/checkout-reminder";
import { updateCheckoutReminderSetting } from "@/lib/checkout-reminder.functions";

type ProjectLike = { id: string; site_brand?: string | null; checkout_reminder_enabled?: boolean | null; checkout_reminder_time?: string | null };

/** Projektets inställning för påminnelsen om utcheckning. På i grundutförandet. */
export function CheckoutReminderSetting({ project }: { project: ProjectLike | undefined }) {
  const qc = useQueryClient();
  const update = useServerFn(updateCheckoutReminderSetting);
  const [saving, setSaving] = useState(false);
  const enabled = project?.checkout_reminder_enabled !== false;
  const time = project ? reminderTimeFor(project) : "17:00";
  const person = project?.site_brand === "byggliggaren" ? "arbetaren" : "medarbetaren";

  async function change(nextEnabled: boolean, nextTime: string) {
    if (!project) return;
    setSaving(true);
    try {
      await update({ data: { projectId: project.id, enabled: nextEnabled, time: nextTime } });
      await qc.invalidateQueries({ queryKey: ["project", project.id] });
      toast.success(nextEnabled ? `Påminnelsen går ut kl. ${nextTime}` : "Påminnelsen är avstängd");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Inställningen kunde inte sparas");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border border-border rounded-md bg-card p-6">
      <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-1 flex items-center gap-2">
        <BellRing className="h-4 w-4" /> Påminnelse om utcheckning
      </h2>
      <p className="text-sm text-muted-foreground mb-4">
        Påslagen i grundutförandet. Den som fortfarande står som incheckad vid vald tid får en notis i mobilen – ingen annan.
        Notisen går bara till den som själv har tackat ja på incheckningssidan, och ingen checkas ut automatiskt.
      </p>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex items-center gap-3">
          <Switch id="checkout-reminder" checked={enabled} onCheckedChange={(checked) => void change(checked, time)} disabled={saving || !project} />
          <Label htmlFor="checkout-reminder" className="font-medium">{enabled ? "På" : "Av"}</Label>
        </div>
        {enabled && (
          <div className="flex items-center gap-2">
            <Label className="text-sm whitespace-nowrap">Tid:</Label>
            <Select value={time} onValueChange={(v) => void change(true, v)} disabled={saving || !project}>
              <SelectTrigger aria-label="Tid för påminnelsen" className="w-[110px]"><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-64">
                {REMINDER_TIME_OPTIONS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {enabled && (
        <p className="mt-4 text-xs text-muted-foreground">
          Svensk tid. Den som checkat in under de senaste två timmarna före klockslaget får ingen påminnelse.
          Du som administrerar får samtidigt en notis vid klockan uppe till höger om någon står kvar – så att {person}s tid kan rättas.
        </p>
      )}
    </div>
  );
}
