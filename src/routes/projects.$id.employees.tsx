import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { fetchCompanies, fetchEmployees } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/projects/$id/employees")({
  component: Employees,
});

function Employees() {
  const { id } = useParams({ from: "/projects/$id/employees" });
  const { data: employees, refetch, isLoading } = useQuery({
    queryKey: ["employees", id],
    queryFn: () => fetchEmployees(id),
  });
  const { data: companies } = useQuery({ queryKey: ["companies", id], queryFn: () => fetchCompanies(id) });
  const [open, setOpen] = useState(false);
  const [companyId, setCompanyId] = useState<string>("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!companyId) return toast.error("Välj företag");
    const payload = {
      company_id: companyId,
      name: String(f.get("name") || "").trim(),
      personal_number: String(f.get("personal_number") || "").trim(),
      phone: String(f.get("phone") || "").trim(),
      role: String(f.get("role") || "").trim(),
    };
    if (!payload.name) return toast.error("Namn krävs");
    const { error } = await supabase.from("employees").insert(payload);
    if (error) return toast.error(error.message);
    setOpen(false);
    setCompanyId("");
    refetch();
  }

  async function onDelete(eid: string) {
    if (!confirm("Ta bort anställd?")) return;
    const { error } = await supabase.from("employees").delete().eq("id", eid);
    if (error) return toast.error(error.message);
    refetch();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Anställda</h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button disabled={!companies?.length}><Plus className="h-4 w-4 mr-1.5" />Lägg till</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Ny anställd</DialogTitle></DialogHeader>
            <form onSubmit={onSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <Label>Företag *</Label>
                <Select value={companyId} onValueChange={setCompanyId}>
                  <SelectTrigger><SelectValue placeholder="Välj företag" /></SelectTrigger>
                  <SelectContent>
                    {companies?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Namn *</Label><Input name="name" required /></div>
              <div className="space-y-1.5"><Label>Personnummer</Label><Input name="personal_number" /></div>
              <div className="space-y-1.5"><Label>Telefon</Label><Input name="phone" /></div>
              <div className="space-y-1.5"><Label>Roll</Label><Input name="role" placeholder="t.ex. Snickare" /></div>
              <DialogFooter><Button type="submit">Spara</Button></DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {!companies?.length && (
        <p className="text-sm text-muted-foreground mb-3">Lägg till företag först.</p>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Laddar…</p>
      ) : !employees || employees.length === 0 ? (
        <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-8 text-center">Inga anställda än.</p>
      ) : (
        <div className="border border-border rounded-md bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
              <tr><th className="px-4 py-2.5">Namn</th><th className="px-4 py-2.5">Roll</th><th className="px-4 py-2.5">Företag</th><th className="px-4 py-2.5 text-right">Åtgärd</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {employees.map((e: any) => (
                <tr key={e.id}>
                  <td className="px-4 py-3 font-medium">{e.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{e.role || "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{e.companies?.name}</td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="sm" onClick={() => onDelete(e.id)}><Trash2 className="h-4 w-4" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
