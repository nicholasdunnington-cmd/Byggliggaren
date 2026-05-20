import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { fetchProjectByToken } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { LogIn, LogOut, CheckCircle2, HardHat, UserPlus } from "lucide-react";

export const Route = createFileRoute("/checkin/$token")({
  component: Checkin,
});

function Checkin() {
  const { token } = useParams({ from: "/checkin/$token" });
  const qc = useQueryClient();
  const { data: project, isLoading, isError } = useQuery({
    queryKey: ["project-by-token", token],
    queryFn: () => fetchProjectByToken(token),
  });
  const { data: employees } = useQuery({
    queryKey: ["checkin-employees", project?.id],
    queryFn: async () => {
      if (!project) return [];
      const { data, error } = await supabase
        .from("employees")
        .select("id, name, role, companies!inner(name, project_id)")
        .eq("companies.project_id", project.id)
        .order("name");
      if (error) throw error;
      return data;
    },
    enabled: !!project,
  });
  const { data: companies } = useQuery({
    queryKey: ["checkin-companies", project?.id],
    queryFn: async () => {
      if (!project) return [];
      const { data, error } = await supabase
        .from("companies")
        .select("id, name")
        .eq("project_id", project.id)
        .order("name");
      if (error) throw error;
      return data;
    },
    enabled: !!project,
  });

  const [employeeId, setEmployeeId] = useState<string>("");
  const [done, setDone] = useState<null | "in" | "out">(null);
  const [busy, setBusy] = useState(false);

  // Self-registration state
  const [regOpen, setRegOpen] = useState(false);
  const [regName, setRegName] = useState("");
  const [regPnr, setRegPnr] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regRole, setRegRole] = useState("");
  const [regCompanyId, setRegCompanyId] = useState<string>("");
  const [regNewCompany, setRegNewCompany] = useState("");
  const [regOrgNr, setRegOrgNr] = useState("");
  const [regBusy, setRegBusy] = useState(false);

  function resetReg() {
    setRegName(""); setRegPnr(""); setRegPhone(""); setRegRole("");
    setRegCompanyId(""); setRegNewCompany(""); setRegOrgNr("");
  }

  async function submitRegistration() {
    if (!project) return;
    if (!regName.trim()) return alert("Ange ditt namn");
    const usingNewCompany = regCompanyId === "__new__" || !regCompanyId;
    if (usingNewCompany && !regNewCompany.trim()) return alert("Ange företagsnamn");
    setRegBusy(true);
    try {
      let companyId = regCompanyId;
      if (usingNewCompany) {
        const { data: newCo, error: coErr } = await supabase
          .from("companies")
          .insert({
            project_id: project.id,
            name: regNewCompany.trim(),
            org_nr: regOrgNr.trim(),
            type: "under",
          })
          .select("id")
          .single();
        if (coErr) throw coErr;
        companyId = newCo.id;
      }
      const { data: newEmp, error: empErr } = await supabase
        .from("employees")
        .insert({
          company_id: companyId,
          name: regName.trim(),
          personal_number: regPnr.trim(),
          phone: regPhone.trim(),
          role: regRole.trim(),
        })
        .select("id")
        .single();
      if (empErr) throw empErr;
      await qc.invalidateQueries({ queryKey: ["checkin-employees", project.id] });
      await qc.invalidateQueries({ queryKey: ["checkin-companies", project.id] });
      setEmployeeId(newEmp.id);
      setRegOpen(false);
      resetReg();
    } catch (e: any) {
      alert(e?.message ?? "Kunde inte registrera");
    } finally {
      setRegBusy(false);
    }
  }

  async function act(type: "in" | "out") {
    if (!employeeId || !project) return;
    setBusy(true);
    const { error } = await supabase.from("check_ins").insert({
      project_id: project.id,
      employee_id: employeeId,
      type,
    });
    setBusy(false);
    if (error) return alert(error.message);
    setDone(type);
    setTimeout(() => { setDone(null); setEmployeeId(""); }, 2500);
  }

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Laddar…</div>;
  }
  if (isError || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center">
          <h1 className="text-xl font-semibold">Ogiltig QR-kod</h1>
          <p className="text-muted-foreground mt-1">Projektet hittades inte.</p>
        </div>
      </div>
    );
  }
  if (!project.active) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center max-w-sm">
          <HardHat className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <h1 className="text-xl font-semibold">Projektet är inte aktivt</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Personalliggaren för <span className="font-medium text-foreground">{project.name}</span> är pausad. Kontakta projektansvarig för att aktivera den.
          </p>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background">
        <div className="text-center">
          <CheckCircle2 className="h-20 w-20 text-success mx-auto mb-4" strokeWidth={2} />
          <h1 className="text-3xl font-semibold">Registrerat</h1>
          <p className="text-muted-foreground mt-2">{done === "in" ? "Incheckad" : "Utcheckad"}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b border-border px-4 py-4 text-center">
        <div className="flex items-center justify-center gap-2 text-muted-foreground text-xs uppercase tracking-widest">
          <HardHat className="h-3.5 w-3.5" />Personalliggare
        </div>
        <h1 className="text-xl font-semibold mt-1">{project.name}</h1>
        {project.address && <p className="text-sm text-muted-foreground">{project.address}</p>}
      </header>

      <main className="flex-1 flex flex-col p-5 max-w-md mx-auto w-full">
        <div className="mb-5">
          <label className="block text-sm font-medium mb-2">Välj namn</label>
          <Select value={employeeId} onValueChange={setEmployeeId}>
            <SelectTrigger className="h-12 text-base"><SelectValue placeholder="Välj…" /></SelectTrigger>
            <SelectContent>
              {employees?.length ? employees.map((e: any) => (
                <SelectItem key={e.id} value={e.id} className="text-base py-3">
                  {e.name} {e.role ? <span className="text-muted-foreground">· {e.role}</span> : null}
                </SelectItem>
              )) : <div className="px-3 py-2 text-sm text-muted-foreground">Inga anställda registrerade</div>}
            </SelectContent>
          </Select>
          <button
            type="button"
            onClick={() => setRegOpen(true)}
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
          >
            <UserPlus className="h-4 w-4" /> Jag finns inte i listan
          </button>
        </div>

        <Dialog open={regOpen} onOpenChange={(o) => { setRegOpen(o); if (!o) resetReg(); }}>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Registrera dig</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Företag</label>
                <Select value={regCompanyId} onValueChange={setRegCompanyId}>
                  <SelectTrigger><SelectValue placeholder="Välj företag…" /></SelectTrigger>
                  <SelectContent>
                    {companies?.map((c: any) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                    <SelectItem value="__new__">+ Lägg till nytt företag</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {regCompanyId === "__new__" && (
                <div className="space-y-3 border-l-2 border-border pl-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">Företagsnamn *</label>
                    <Input value={regNewCompany} onChange={(e) => setRegNewCompany(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Organisationsnummer</label>
                    <Input value={regOrgNr} onChange={(e) => setRegOrgNr(e.target.value)} placeholder="556677-8899" />
                  </div>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">Namn *</label>
                <Input value={regName} onChange={(e) => setRegName(e.target.value)} autoComplete="name" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Personnummer</label>
                <Input value={regPnr} onChange={(e) => setRegPnr(e.target.value)} placeholder="ÅÅÅÅMMDD-XXXX" inputMode="numeric" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Telefon</label>
                <Input value={regPhone} onChange={(e) => setRegPhone(e.target.value)} inputMode="tel" autoComplete="tel" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Roll / Yrke</label>
                <Input value={regRole} onChange={(e) => setRegRole(e.target.value)} placeholder="t.ex. Snickare" />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => { setRegOpen(false); resetReg(); }}>Avbryt</Button>
              <Button onClick={submitRegistration} disabled={regBusy}>
                {regBusy ? "Sparar…" : "Registrera & välj mig"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>


        <div className="grid grid-cols-1 gap-3 mt-auto">
          <Button
            disabled={!employeeId || busy}
            onClick={() => act("in")}
            className="h-20 text-xl font-semibold bg-success hover:bg-success/90 text-success-foreground"
          >
            <LogIn className="h-6 w-6 mr-2" />CHECKA IN
          </Button>
          <Button
            disabled={!employeeId || busy}
            onClick={() => act("out")}
            variant="destructive"
            className="h-20 text-xl font-semibold"
          >
            <LogOut className="h-6 w-6 mr-2" />CHECKA UT
          </Button>
        </div>
      </main>
    </div>
  );
}
