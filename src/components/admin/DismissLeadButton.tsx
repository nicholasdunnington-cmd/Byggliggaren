import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { LEAD_SOURCES, type DismissableLeadSource } from "@/lib/lead-followups";

async function setDismissed(source: DismissableLeadSource, id: string | number, value: string | null) {
  const def = LEAD_SOURCES[source];
  const key = def.idCol === "cfar_nr" ? Number(id) : id;
  const { error } = await (supabase as any).from(def.table).update({ dismissed_at: value }).eq(def.idCol, key);
  if (error) { toast.error(error.message); return false; }
  return true;
}

/** Kryss som tar bort ett föreslaget lead från listorna; raden ligger kvar dold så att nästa hämtning inte lägger tillbaka den. */
export function DismissLeadButton({ source, id, name, onChange }: {
  source: DismissableLeadSource; id: string | number; name: string; onChange: () => void;
}) {
  async function dismiss() {
    if (!(await setDismissed(source, id, new Date().toISOString()))) return;
    onChange();
    toast.success(`${name} är borttagen från listan.`, {
      action: { label: "Ångra", onClick: () => void setDismissed(source, id, null).then((ok) => ok && onChange()) },
    });
  }
  return (
    <Button type="button" size="icon" variant="ghost" className="ml-auto h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
      aria-label={`Ta bort ${name} från listan`} title="Ta bort från listan" onClick={() => void dismiss()}>
      <X />
    </Button>
  );
}
