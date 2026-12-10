import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { IdCard } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { CARD_NUMBER_LABEL, showsCardNumberField } from "@/lib/id-card-number";
import { updateCardNumberRequirement } from "@/lib/id-card-number.functions";

type ProjectLike = { id: string; site_brand?: string | null; industry?: string | null; card_number_required?: boolean | null };

/** Byggprojektets val att kräva kortnummer på personer. Av i grundutförandet. */
export function CardNumberRequirementSetting({ project }: { project: ProjectLike | undefined }) {
  const qc = useQueryClient();
  const update = useServerFn(updateCardNumberRequirement);
  const [saving, setSaving] = useState(false);
  if (!project || !showsCardNumberField(project.site_brand, project.industry)) return null;
  const required = project.card_number_required === true;
  const projectId = project.id;

  async function change(next: boolean) {
    setSaving(true);
    try {
      await update({ data: { projectId, required: next } });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["project", projectId] }),
        qc.invalidateQueries({ queryKey: ["project-quality", projectId] }),
      ]);
      toast.success(next ? "Kortnummer krävs nu på nya personer" : "Kortnummer är åter frivilligt");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Inställningen kunde inte sparas");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border border-border rounded-md bg-card p-6">
      <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-1 flex items-center gap-2">
        <IdCard className="h-4 w-4" /> Kortnummer
      </h2>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <Label htmlFor="card-number-required" className="font-medium">Kräv {CARD_NUMBER_LABEL.charAt(0).toLowerCase() + CARD_NUMBER_LABEL.slice(1)}</Label>
          <p className="mt-1 text-sm text-muted-foreground">
            Avstängt i grundutförandet. När kravet är på måste kortnumret fyllas i när en person läggs till eller ändras,
            även när arbetaren registrerar sig själv via QR-koden.
          </p>
        </div>
        <Switch id="card-number-required" className="shrink-0" checked={required} onCheckedChange={(v) => void change(v)} disabled={saving} />
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        För er interna kontroll av behörighetskort på arbetsplatsen. Ingår inte i Skatteverkets lagstadgade personalliggare.
        Personer som redan finns i projektet kan fortsätta checka in och visas i kvalitetskontrollen tills kortnumret är ifyllt.
      </p>
    </div>
  );
}
