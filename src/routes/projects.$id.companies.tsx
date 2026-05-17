import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { fetchCompanies } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/projects/$id/companies")({
  component: Companies,
});

function Companies() {
  const { id } = useParams({ from: "/projects/$id/companies" });
  const { data: companies, refetch, isLoading } = useQuery({
    queryKey: ["companies", id],
    queryFn: () => fetchCompanies(id),
  });
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("under");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const payload = {
      project_id: id,
      name: String(f.get("name") || "").trim(),
      org_nr: String(f.get("org_nr") || "").trim(),
      contact_person: String(f.get("contact_person") || "").trim(),
      phone: String(f.get("phone") || "").trim(),
      type,
    };
    if (!payload.name) return toast.error("Företagsnamn krävs");
    const { error } = await supabase.from("companies").insert(payload);
    if (error) return toast.error(error.message);
    setOpen(false);
    refetch();
  }

  async function onDelete(cid: string) {
    if (!confirm("Ta bort företaget och alla anställda?")) return;
    const { error } = await supabase.from("companies").delete().eq("id", cid);
    if (error) return toast.error(error.message);
    refetch();
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Företag</h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-1.5" />Lägg till</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Nytt företag</DialogTitle></DialogHeader>
            <form onSubmit={onSubmit} className="space-y-3">
              <div className="space-y-1.5"><Label>Företagsnamn *</Label><Input name="name" required /></div>
              <div className="space-y-1.5"><Label>Org.nummer</Label><Input name="org_nr" /></div>
              <div className="space-y-1.5"><Label>Kontaktperson</Label><Input name="contact_person" /></div>
              <div className="space-y-1.5"><Label>Telefon</Label><Input name="phone" /></div>
              <div className="space-y-1.5">
                <Label>Typ</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="huvud">Huvudentreprenör</SelectItem>
                    <SelectItem value="under">Underentreprenör</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter><Button type="submit">Spara</Button></DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Laddar…</p>
      ) : !companies || companies.length === 0 ? (
        <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-8 text-center">Inga företag än.</p>
      ) : (
        <div className="border border-border rounded-md bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
              <tr><th className="px-4 py-2.5">Namn</th><th className="px-4 py-2.5">Org.nr</th><th className="px-4 py-2.5">Typ</th><th className="px-4 py-2.5 text-right">Åtgärd</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {companies.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.org_nr || "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.type === "huvud" ? "Huvud" : "Under"}</td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="sm" onClick={() => onDelete(c.id)}><Trash2 className="h-4 w-4" /></Button>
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
