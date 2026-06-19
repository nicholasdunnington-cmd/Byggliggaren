import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  getCheckinDirectory,
  getMyCheckinStatus,
  recordCheckIn,
  selfRegisterEmployee,
} from "@/lib/checkin.functions";
import { fetchProjectByToken } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { LogIn, LogOut, CheckCircle2, HardHat, UserPlus, Languages } from "lucide-react";
import { DICTS, LANGUAGES, RTL_LANGS, detectLang, type Lang } from "@/lib/checkin-i18n";
import logo from "@/assets/logo.jpeg";

export const Route = createFileRoute("/checkin/$token")({
  component: Checkin,
});

function Checkin() {
  const { token } = useParams({ from: "/checkin/$token" });
  const qc = useQueryClient();

  const [lang, setLang] = useState<Lang>("sv");
  useEffect(() => { setLang(detectLang()); }, []);
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem("checkin-lang", lang);
    const isRtl = RTL_LANGS.includes(lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
  }, [lang]);
  const t = DICTS[lang];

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

  const { data: myStatus } = useQuery({
    queryKey: ["checkin-my-status", employeeId, project?.id],
    queryFn: async () => {
      if (!employeeId || !project) return null;
      const { data, error } = await supabase
        .from("check_ins")
        .select("type, ts")
        .eq("employee_id", employeeId)
        .eq("project_id", project.id)
        .order("ts", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!employeeId && !!project,
    refetchInterval: 30000,
  });

  // Remember last user on this device, per project
  useEffect(() => {
    if (!project) return;
    const stored = window.localStorage.getItem(`checkin-default:${project.id}`);
    if (stored) setEmployeeId(stored);
  }, [project?.id]);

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
    if (!regName.trim()) return alert(t.enterName);
    const usingNewCompany = regCompanyId === "__new__" || !regCompanyId;
    if (usingNewCompany && !regNewCompany.trim()) return alert(t.enterCompany);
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
      const msg = (e?.message ?? "").toLowerCase();
      if (msg.includes("row-level security") || msg.includes("violates")) {
        alert(t.projectInactiveRegister);
      } else {
        alert(e?.message ?? t.couldNotRegister);
      }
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
    window.localStorage.setItem(`checkin-default:${project.id}`, employeeId);
    await qc.invalidateQueries({ queryKey: ["checkin-my-status", employeeId, project.id] });
    setDone(type);
    setTimeout(() => { setDone(null); }, 2500);
  }

  const LangPicker = (
    <Select value={lang} onValueChange={(v) => setLang(v as Lang)}>
      <SelectTrigger className="h-9 w-auto gap-1.5 border-0 bg-transparent text-sm focus:ring-0">
        <Languages className="h-4 w-4" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {LANGUAGES.map((l) => (
          <SelectItem key={l.code} value={l.code}>
            <span className="mr-2">{l.flag}</span>{l.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">{t.loading}</div>;
  }
  if (isError || !project) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center">
          <h1 className="text-xl font-semibold">{t.invalidQr}</h1>
          <p className="text-muted-foreground mt-1">{t.projectNotFound}</p>
        </div>
      </div>
    );
  }
  if (!project.active) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <div className="flex justify-end p-2">{LangPicker}</div>
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center max-w-sm">
            <HardHat className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <h1 className="text-xl font-semibold">{t.notActiveTitle}</h1>
            <p className="text-muted-foreground mt-2 text-sm">{t.notActiveBody(project.name)}</p>
          </div>
        </div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background">
        <div className="text-center">
          <CheckCircle2 className="h-20 w-20 text-success mx-auto mb-4" strokeWidth={2} />
          <h1 className="text-3xl font-semibold">{t.registered}</h1>
          <p className="text-muted-foreground mt-2">{done === "in" ? t.checkedIn : t.checkedOut}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b border-border px-4 pt-2 pb-3">
        <div className="flex items-center justify-between">
          <img src={logo} alt="Byggliggaren" className="h-8 w-auto rounded" />
          {LangPicker}
        </div>
        <div className="text-center mt-1">
          <div className="flex items-center justify-center gap-2 text-muted-foreground text-xs uppercase tracking-widest">
            <HardHat className="h-3.5 w-3.5" />{t.staffLog}
          </div>
          <h1 className="text-xl font-semibold mt-1">{project.name}</h1>
          {project.address && <p className="text-sm text-muted-foreground">{project.address}</p>}
        </div>
      </header>

      <main className="flex-1 flex flex-col p-4 max-w-md mx-auto w-full">
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">{t.selectName}</label>
          <Select value={employeeId} onValueChange={setEmployeeId}>
            <SelectTrigger className="h-12 text-base"><SelectValue placeholder={t.selectPlaceholder} /></SelectTrigger>
            <SelectContent>
              {employees?.length ? employees.map((e: any) => (
                <SelectItem key={e.id} value={e.id} className="text-base py-3">
                  {e.name} {e.role ? <span className="text-muted-foreground">· {e.role}</span> : null}
                </SelectItem>
              )) : <div className="px-3 py-2 text-sm text-muted-foreground">{t.noEmployees}</div>}
            </SelectContent>
          </Select>
          <button
            type="button"
            onClick={() => setRegOpen(true)}
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
          >
            <UserPlus className="h-4 w-4" /> {t.notInList}
          </button>
          {employeeId && (
            <div className="mt-3">
              {myStatus?.type === "in" ? (
                <div className="flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-3 py-2 text-sm text-success-foreground">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  <span className="font-medium text-foreground">{t.checkedIn}</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {new Date(myStatus.ts).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
                  <LogOut className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{t.checkedOut}</span>
                  {myStatus?.ts && (
                    <span className="ml-auto text-xs text-muted-foreground">
                      {new Date(myStatus.ts).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <Dialog open={regOpen} onOpenChange={(o) => { setRegOpen(o); if (!o) resetReg(); }}>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t.register}</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">{t.company}</label>
                <Select value={regCompanyId} onValueChange={setRegCompanyId}>
                  <SelectTrigger><SelectValue placeholder={t.selectCompany} /></SelectTrigger>
                  <SelectContent>
                    {companies?.map((c: any) => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                    <SelectItem value="__new__">{t.addNewCompany}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {regCompanyId === "__new__" && (
                <div className="space-y-3 border-l-2 border-border pl-3">
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.companyName}</label>
                    <Input value={regNewCompany} onChange={(e) => setRegNewCompany(e.target.value)} />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">{t.orgNumber}</label>
                    <Input value={regOrgNr} onChange={(e) => setRegOrgNr(e.target.value)} />
                  </div>
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">{t.name}</label>
                <Input value={regName} onChange={(e) => setRegName(e.target.value)} autoComplete="name" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.personalNumber}</label>
                <Input value={regPnr} onChange={(e) => setRegPnr(e.target.value)} inputMode="numeric" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.phone}</label>
                <Input value={regPhone} onChange={(e) => setRegPhone(e.target.value)} inputMode="tel" autoComplete="tel" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">{t.role}</label>
                <Input value={regRole} onChange={(e) => setRegRole(e.target.value)} placeholder={t.rolePlaceholder} />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => { setRegOpen(false); resetReg(); }}>{t.cancel}</Button>
              <Button onClick={submitRegistration} disabled={regBusy}>
                {regBusy ? t.saving : t.save}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <div className="grid grid-cols-1 gap-3">
          <Button
            disabled={!employeeId || busy}
            onClick={() => act("in")}
            className="h-20 text-xl font-semibold bg-success hover:bg-success/90 text-success-foreground"
          >
            <LogIn className="h-6 w-6 mr-2" />{t.checkIn}
          </Button>
          <Button
            disabled={!employeeId || busy}
            onClick={() => act("out")}
            variant="destructive"
            className="h-20 text-xl font-semibold"
          >
            <LogOut className="h-6 w-6 mr-2" />{t.checkOut}
          </Button>
        </div>

        <section className="mt-8 rounded-lg border border-border bg-muted/40 p-4">
          <h2 className="text-sm font-semibold mb-2">{t.whyTitle}</h2>
          <ul className="text-sm text-muted-foreground space-y-1.5 list-disc pl-5">
            <li>{t.whyPoints[0]}</li>
            <li>{t.whyPoints[1]}</li>
          </ul>
        </section>
      </main>

      <footer className="py-4 text-center text-xs text-muted-foreground">
        <a href="/gdpr" className="hover:text-foreground hover:underline">{t.gdpr}</a>
      </footer>
    </div>
  );
}
