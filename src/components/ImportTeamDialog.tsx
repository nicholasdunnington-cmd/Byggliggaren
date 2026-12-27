import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Users, Building2 } from "lucide-react";
import { toast } from "sonner";
import { fetchPreviousTeam, type PreviousTeamCompany } from "@/lib/queries";

export function ImportTeamDialog({ projectId, onImported, compact = false }: { projectId: string; onImported: () => void; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  const { data: groups, isLoading } = useQuery({
    queryKey: ["previous_team", projectId],
    queryFn: () => fetchPreviousTeam(projectId),
    enabled: open,
  });

  function toggleCompany(g: PreviousTeamCompany, on: boolean) {
    setSelected((s) => {
      const next = { ...s, [`c:${g.id}`]: on };
      for (const e of g.employees) next[`e:${e.id}`] = on;
      return next;
    });
  }

  async function importSelected() {
    if (!groups) return;
    setSaving(true);
    try {
      let companyCount = 0;
      let personCount = 0;

      // Existing companies in this project, matched on org_nr or name
      const { data: existing } = await supabase
        .from("companies")
        .select("id, name, org_nr")
        .eq("project_id", projectId);

      for (const g of groups) {
        const employees = g.employees.filter((e) => selected[`e:${e.id}`]);
        if (!selected[`c:${g.id}`] && employees.length === 0) continue;

        let targetId = existing?.find(
          (c) =>
            (g.org_nr && c.org_nr && c.org_nr.trim() === g.org_nr.trim()) ||
            c.name.trim().toLowerCase() === g.name.trim().toLowerCase(),
        )?.id;

        if (!targetId) {
          const { data: created, error } = await supabase
            .from("companies")
            .insert({
              project_id: projectId,
              name: g.name,
              org_nr: g.org_nr ?? "",
              contact_person: g.contact_person ?? "",
              phone: g.phone ?? "",
              type: g.type ?? "under",
            })
            .select("id")
            .single();
          if (error) throw error;
          targetId = created.id;
          companyCount++;
        }

        if (employees.length) {
          const { data: existingPeople } = await supabase
            .from("employees")
            .select("name, personal_number")
            .eq("company_id", targetId);
          const rows = employees
            .filter(
              (e) =>
                !existingPeople?.some(
                  (p) =>
                    (e.personal_number && p.personal_number && p.personal_number.trim() === e.personal_number.trim()) ||
                    p.name.trim().toLowerCase() === e.name.trim().toLowerCase(),
                ),
            )
            .map((e) => ({
              company_id: targetId!,
              name: e.name,
              personal_number: e.personal_number ?? "",
              phone: e.phone ?? "",
              email: e.email ?? "",
              role: e.role ?? "",
            }));
          if (rows.length) {
            const { error } = await supabase.from("employees").insert(rows);
            if (error) throw error;
            personCount += rows.length;
          }
        }
      }

      if (companyCount === 0 && personCount === 0) {
        toast.info("Inget nytt att importera – valda uppgifter finns redan i projektet.");
      } else {
        toast.success(`Importerade ${companyCount} företag och ${personCount} personer.`);
      }
      setOpen(false);
      setSelected({});
      onImported();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Kunde inte importera");
    } finally {
      setSaving(false);
    }
  }

  const anySelected = Object.values(selected).some(Boolean);

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setSelected({});
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className={compact ? "order-2" : undefined} aria-label="Hämta från tidigare projekt">
          <Users className="h-4 w-4 mr-1.5" />
          {compact ? "Hämta" : "Hämta från tidigare projekt"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Hämta företag och personer</DialogTitle>
          <DialogDescription>
            Välj företag och personer du redan registrerat på dina andra projekt – uppgifterna kopieras hit så du slipper fylla i dem igen.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <p className="text-sm text-muted-foreground">Laddar…</p>
        ) : !groups || groups.length === 0 ? (
          <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-6 text-center">
            Inga företag eller personer att hämta från dina andra projekt.
          </p>
        ) : (
          <div className="max-h-[50vh] overflow-y-auto space-y-4 pr-1">
            {groups.map((g) => (
              <div key={g.id} className="border border-border rounded-md p-3">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <Checkbox
                    checked={!!selected[`c:${g.id}`]}
                    onCheckedChange={(v) => toggleCompany(g, v === true)}
                  />
                  <span className="min-w-0">
                    <span className="font-medium text-sm flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                      {g.name}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {g.org_nr || "Org.nr saknas"} · från {g.project_name}
                    </span>
                  </span>
                </label>
                {g.employees.length > 0 && (
                  <div className="mt-2 pl-7 space-y-1.5">
                    {g.employees.map((e) => (
                      <label key={e.id} className="flex items-center gap-2.5 text-sm cursor-pointer">
                        <Checkbox
                          checked={!!selected[`e:${e.id}`]}
                          onCheckedChange={(v) =>
                            setSelected((s) => ({ ...s, [`e:${e.id}`]: v === true }))
                          }
                        />
                        <span>
                          {e.name}
                          {e.role ? <span className="text-muted-foreground"> · {e.role}</span> : null}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <DialogFooter>
          <CtaPill size="sm" disabled={!anySelected || saving} onClick={importSelected}>
            {saving ? "Importerar…" : "Importera valda"}
          </CtaPill>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
