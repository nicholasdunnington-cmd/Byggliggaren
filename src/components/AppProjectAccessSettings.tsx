import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Eye, Loader2, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { askConfirm } from "@/components/ConfirmHost";
import { getAppAccessSettings, inviteAppProjectUser, removeAppProjectUser } from "@/lib/app-project-access.functions";
import { toast } from "sonner";

export function AppProjectAccessSettings({ projectId, isOwner }: { projectId: string; isOwner: boolean }) {
  const load = useServerFn(getAppAccessSettings), invite = useServerFn(inviteAppProjectUser), remove = useServerFn(removeAppProjectUser);
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"builder" | "contractor">("builder");
  const [companyId, setCompanyId] = useState("");
  const [busy, setBusy] = useState(false);
  const { data, isLoading, error } = useQuery({ queryKey: ["app-project-access", projectId], queryFn: () => load({ data: { projectId } }), enabled: isOwner });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await invite({ data: { projectId, email, role, ...(role === "contractor" ? { companyId } : {}) } });
      setEmail(""); await qc.invalidateQueries({ queryKey: ["app-project-access", projectId] });
      toast.success("Behörigheten är sparad. Personen ser projektet när de loggar in i appen med samma e-postadress.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Behörigheten kunde inte sparas"); }
    finally { setBusy(false); }
  }
  async function revoke(memberId: string) {
    if (!(await askConfirm({ title: "Ta bort appbehörigheten?", description: "Personen kan inte längre öppna den här projektvyn i appen.", confirmLabel: "Ta bort", destructive: true }))) return;
    try { await remove({ data: { projectId, memberId } }); await qc.invalidateQueries({ queryKey: ["app-project-access", projectId] }); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Behörigheten kunde inte tas bort"); }
  }
  return <section className="space-y-4 border-t border-border pt-6">
    <h2 className="flex items-center gap-2 text-base font-semibold"><Eye className="h-4 w-4" />Byggherre och UE-chef</h2>
    {!isOwner ? <p className="text-sm text-muted-foreground">Projektets ägare tilldelar dessa behörigheter.</p> : <>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1"><Label htmlFor="app-access-email">E-postadress</Label><Input id="app-access-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="app-access-role">Behörighet</Label><Select value={role} onValueChange={v => setRole(v === "contractor" ? "contractor" : "builder")}><SelectTrigger id="app-access-role"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="builder">Byggherre – skrivskyddat</SelectItem><SelectItem value="contractor">UE-chef – eget företag</SelectItem></SelectContent></Select></div>
        {role === "contractor" && <div className="space-y-1 sm:col-span-2"><Label htmlFor="app-access-company">Företag</Label><Select value={companyId} onValueChange={setCompanyId}><SelectTrigger id="app-access-company"><SelectValue placeholder="Välj företag" /></SelectTrigger><SelectContent>{data?.companies.filter(c => c.org_nr?.replace(/\D/g, "").length === 10).map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>}
        <Button type="submit" className="sm:col-span-2 sm:justify-self-start" disabled={busy || !email || (role === "contractor" && !companyId)}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}Tilldela appbehörighet</Button>
      </form>
      {isLoading && <p className="text-sm text-muted-foreground">Laddar…</p>}
      {error && <p role="alert" className="text-sm text-destructive">Behörigheterna kunde inte hämtas.</p>}
      <ul className="divide-y divide-border">{data?.members.map(m => <li key={m.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium">{m.invited_email}</p><p className="text-xs text-muted-foreground">{m.role === "builder" ? "Byggherre · Skrivskyddat" : `UE-chef · ${data.companies.find(c => c.id === m.company_id)?.name ?? "Eget företag"}`} · {m.accepted_at ? "Öppnad" : "Väntar på första inloggning"}</p></div><Button variant="ghost" size="icon" aria-label={`Ta bort appbehörighet för ${m.invited_email}`} onClick={() => void revoke(m.id)}><Trash2 className="h-4 w-4" /></Button></li>)}</ul>
    </>}
  </section>;
}