import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Copy } from "lucide-react";
import type { CopyPreview, CopySource } from "@/lib/project-copy";
import { memberInvites, settingsSummary, type CopyOptions } from "@/lib/project-copy-plan";

type Props = {
  sources: CopySource[];
  sourceId: string;
  onSourceChange: (id: string) => void;
  preview: CopyPreview | undefined;
  loading: boolean;
  options: CopyOptions | null;
  onOptionsChange: (o: CopyOptions) => void;
  ownerEmail: string | null;
};

export function CopyFromProjectPanel({ sources, sourceId, onSourceChange, preview, loading, options, onOptionsChange, ownerEmail }: Props) {
  const [showCompanies, setShowCompanies] = useState(false);
  const settings = preview ? settingsSummary(preview.settings) : [];
  const invites = preview ? memberInvites(preview.members, ownerEmail) : [];
  const people = preview?.companies.reduce((n, c) => n + c.employees.length, 0) ?? 0;
  const chosen = new Set(options?.companyIds ?? []);
  const nothing = preview && preview.companies.length === 0 && settings.length === 0 && invites.length === 0;

  function setCompanies(ids: string[]) {
    if (options) onOptionsChange({ ...options, companyIds: ids });
  }

  return (
    <div className="space-y-2 rounded-md border border-primary/30 bg-primary/5 p-2.5">
      <Label htmlFor="copy_source" className="flex items-center gap-1.5 text-xs font-medium text-foreground">
        <Copy className="h-3.5 w-3.5 text-primary" />
        Utgå från ett tidigare projekt
      </Label>
      <select
        id="copy_source"
        value={sourceId}
        onChange={(e) => {
          setShowCompanies(false);
          onSourceChange(e.target.value);
        }}
        className="h-9 w-full min-w-0 max-w-full rounded-md border border-input bg-background px-2 text-sm"
      >
        <option value="">Nej, börja från noll</option>
        {sources.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>
      {!sourceId ? (
        <p className="text-[11px] leading-snug text-muted-foreground">
          Välj ett projekt så slipper du lägga in samma företag, personal och inställningar igen.
        </p>
      ) : loading || !preview || !options ? (
        <p className="text-[11px] text-muted-foreground">Hämtar uppgifter…</p>
      ) : nothing ? (
        <p className="text-[11px] leading-snug text-muted-foreground">Det projektet har inga företag eller inställningar att föra över ännu.</p>
      ) : (
        <div className="space-y-1.5">
          <p className="text-[11px] leading-snug text-muted-foreground">Bocka ur det som inte gäller det nya projektet:</p>
          {preview.companies.length > 0 && (
            <div>
              <label className="flex cursor-pointer items-start gap-2 text-xs">
                <Checkbox
                  className="mt-0.5"
                  checked={chosen.size === preview.companies.length ? true : chosen.size === 0 ? false : "indeterminate"}
                  onCheckedChange={(v) => setCompanies(v === true ? preview.companies.map((c) => c.id) : [])}
                />
                <span className="leading-snug">
                  <span className="font-medium text-foreground">Företag och personal</span>
                  <span className="block text-muted-foreground">
                    {chosen.size} av {preview.companies.length} företag · {preview.companies.filter((c) => chosen.has(c.id)).reduce((n, c) => n + c.employees.length, 0)} av {people} personer
                  </span>
                </span>
              </label>
              <button
                type="button"
                onClick={() => setShowCompanies((v) => !v)}
                className="ml-6 text-[11px] text-primary underline-offset-2 hover:underline"
              >
                {showCompanies ? "Dölj företagen" : "Välj vilka företag"}
              </button>
              {showCompanies && (
                <div className="ml-6 mt-1 space-y-1">
                  {preview.companies.map((c) => (
                    <label key={c.id} className="flex cursor-pointer items-center gap-2 text-xs">
                      <Checkbox
                        checked={chosen.has(c.id)}
                        onCheckedChange={(v) =>
                          setCompanies(v === true ? [...chosen, c.id] : [...chosen].filter((id) => id !== c.id))
                        }
                      />
                      <span className="min-w-0 truncate">
                        {c.name}
                        <span className="text-muted-foreground"> · {c.employees.length} {c.employees.length === 1 ? "person" : "personer"}</span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
          {settings.length > 0 && (
            <label className="flex cursor-pointer items-start gap-2 text-xs">
              <Checkbox className="mt-0.5" checked={options.settings} onCheckedChange={(v) => onOptionsChange({ ...options, settings: v === true })} />
              <span className="leading-snug">
                <span className="font-medium text-foreground">Inställningar</span>
                <span className="block text-muted-foreground">{settings.join(", ")}</span>
              </span>
            </label>
          )}
          {invites.length > 0 && (
            <label className="flex cursor-pointer items-start gap-2 text-xs">
              <Checkbox className="mt-0.5" checked={options.members} onCheckedChange={(v) => onOptionsChange({ ...options, members: v === true })} />
              <span className="min-w-0 leading-snug">
                <span className="font-medium text-foreground">Projektadmins och läsbehörighet</span>
                <span className="block break-all text-muted-foreground">{invites.map((m) => m.invited_email).join(", ")}</span>
              </span>
            </label>
          )}
          <p className="text-[11px] leading-snug text-muted-foreground">
            Huvudentreprenör och org.nummer är ifyllda nedan – ändra om de skiljer sig. Allt kan ändras i projektet efteråt.
          </p>
        </div>
      )}
    </div>
  );
}
