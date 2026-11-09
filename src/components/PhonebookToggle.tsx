import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function PhonebookToggle({ projectId, enabled, adminHint }: { projectId: string; enabled: boolean; adminHint?: string }) {
  const qc = useQueryClient();
  return (
    <div className="rounded-md border border-border bg-muted/30 p-3">
      <label className="flex items-start gap-2.5 cursor-pointer">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 accent-primary"
          checked={enabled}
          onChange={async (e) => {
            const next = e.target.checked;
            const { error } = await supabase.from("projects").update({ phonebook_enabled: next } as any).eq("id", projectId);
            if (error) return toast.error(error.message);
            toast.success(next ? "Telefonbok aktiverad" : "Telefonbok avaktiverad");
            qc.invalidateQueries({ queryKey: ["project", projectId] });
          }}
        />
        <span>
          <span className="block text-sm font-medium">Telefonbok för projektet</span>
          <span className="block text-xs text-muted-foreground">
            Alla på projektet kan se namn, uppgift och mobilnummer till övriga på samma projekt.
            Personer godkänner delningen när de registrerar sig.
          </span>
          {adminHint && <span className="mt-1 block text-xs text-muted-foreground">{adminHint}</span>}
        </span>
      </label>
    </div>
  );
}
