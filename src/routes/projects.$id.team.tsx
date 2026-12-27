import { createFileRoute, useParams } from "@tanstack/react-router";
import { askConfirm } from "@/components/ConfirmHost";
import { RESTAURANT_STAFF_WELCOME_TEMPLATE, restaurantCompanyId, restaurantPageHead, shouldOfferStaffWelcome } from "@/lib/restaurant-settings";
import { useFormViewport } from "@/hooks/use-form-viewport";
import { getSiteBrand } from "@/lib/site-brand";
import { useAppMode } from "@/lib/app-mode";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { fetchCompanies, fetchEmployees, fetchProject } from "@/lib/queries";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormDialogContent } from "@/components/FormDialogContent";
import { Dialog, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Building2, User, Pencil } from "lucide-react";
import { toast } from "sonner";
import { ImportTeamDialog } from "@/components/ImportTeamDialog";
import { IdScanDialog } from "@/components/IdScanDialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreVertical, ScanLine } from "lucide-react";
import { ProjectQualityCheck } from "@/components/ProjectQualityCheck";
import { AdminPhonebookDialog } from "@/components/AdminPhonebookDialog";
import { CARD_NUMBER_LABEL, cleanCardNumber, showsCardNumberField } from "@/lib/id-card-number";
import { useServerFn } from "@tanstack/react-start";
import { checkProjectCompanies } from "@/lib/company-registry.functions";
import { CompanyRegistryStatus } from "@/components/CompanyRegistryStatus";
import { SKATTEVERKET_LINKS } from "@/lib/skatteverket-links";
import { RefreshCw } from "lucide-react";
import { OrgNrCompanyFields } from "@/components/OrgNrCompanyFields";
import { SAFETY_ROLES, joinRole, splitRole } from "@/lib/safety-roles";


export const Route = createFileRoute("/projects/$id/team")({
  head: () => restaurantPageHead("Personal", "Hantera personal, kontaktuppgifter och roller i din verksamhet."),
  component: Team,
});

type CompanyRow = { id: string; name: string; org_nr: string; contact_person: string; phone: string };
type EmployeeRow = { id: string; name: string; role: string; personal_number: string; phone: string; email: string; company_id: string; id_card_number?: string; companies?: { name: string } };

function Team() {
  const nativeApp = useAppMode().native;
  const { id } = useParams({ from: "/projects/$id/team" });
  const { data: companies, refetch: refetchCompanies, isLoading: loadingCompanies } = useQuery({
    queryKey: ["companies", id],
    queryFn: () => fetchCompanies(id),
  });
  const { data: employees, refetch: refetchEmployees, isLoading: loadingEmployees } = useQuery({
    queryKey: ["employees", id],
    queryFn: () => fetchEmployees(id),
  });
  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const isLoggen = getSiteBrand() === "personalloggen";
  const [savingPerson, setSavingPerson] = useState(false);
  const isBygg = (project as { industry?: string } | undefined)?.industry !== undefined
    ? (project as { industry?: string }).industry === "bygg"
    : true;
  const showCard = !isLoggen && showsCardNumberField(
    getSiteBrand() === "pizza" || (project as { site_brand?: string } | undefined)?.site_brand === "pizza" ? "pizza"
      : getSiteBrand() === "personalloggen" || (project as { site_brand?: string } | undefined)?.site_brand === "personalloggen" ? "personalloggen" : "byggliggaren",
    (project as { industry?: string } | undefined)?.industry,
  );
  const cardRequired = showCard && (project as { card_number_required?: boolean } | undefined)?.card_number_required === true;


  const checkRegistry = useServerFn(checkProjectCompanies);
  const registryEnabled = !isLoggen && getSiteBrand() !== "pizza" && (project as { site_brand?: string } | undefined)?.site_brand === "byggliggaren" && Boolean(companies?.length);
  const registryKey = (companies ?? []).map((c) => `${c.id}:${c.org_nr ?? ""}`).join("|");
  const { data: registry, refetch: refetchRegistry, isFetching: checkingRegistry } = useQuery({
    queryKey: ["company-registry", id, registryKey],
    queryFn: () => checkRegistry({ data: { projectId: id } }),
    enabled: registryEnabled,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  const registryById = new Map((registry?.checks ?? []).map((c) => [c.company_id, c]));
  async function recheckCompany(companyId: string) {
    try { await checkRegistry({ data: { projectId: id, recheckCompanyId: companyId } }); await refetchRegistry(); toast.success("Företaget har kontrollerats igen"); }
    catch { toast.error("Kontrollen kunde inte genomföras just nu"); }
  }

  const [companyOpen, setCompanyOpen] = useState(false);
  const [personOpen, setPersonOpen] = useState(false);
  const [idScanOpen, setIdScanOpen] = useState(false);
  const [prefill, setPrefill] = useState({ name: "", personalNumber: "", key: 0 });
  const [companyId, setCompanyId] = useState<string>("");
  const [editCompany, setEditCompany] = useState<CompanyRow | null>(null);
  const [editPerson, setEditPerson] = useState<EmployeeRow | null>(null);
  const formViewport = useFormViewport(isLoggen && (personOpen || Boolean(editPerson)));

  async function addCompany(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const payload = {
      project_id: id,
      name: String(f.get("name") || "").trim(),
      org_nr: String(f.get("org_nr") || "").trim(),
      contact_person: String(f.get("contact_person") || "").trim(),
      phone: String(f.get("phone") || "").trim(),
      type: "under",
    };
    if (!payload.name) return toast.error("Företagsnamn krävs");
    const { error } = await supabase.from("companies").insert(payload);
    if (error) return toast.error(error.message);
    setCompanyOpen(false);
    refetchCompanies();
  }

  async function saveEditCompany(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editCompany) return;
    const f = new FormData(e.currentTarget);
    const payload = {
      name: String(f.get("name") || "").trim(),
      org_nr: String(f.get("org_nr") || "").trim(),
      contact_person: String(f.get("contact_person") || "").trim(),
      phone: String(f.get("phone") || "").trim(),
    };
    if (!payload.name) return toast.error("Företagsnamn krävs");
    const { error } = await supabase.from("companies").update(payload).eq("id", editCompany.id);
    if (error) return toast.error(error.message);
    setEditCompany(null);
    refetchCompanies();
  }

  /** Välkomstmejl med applänkar till ny restaurangpersonal. Mottagare och innehåll bestäms på servern; högst ett per person. */
  async function sendStaffWelcome(employeeId: string, email: string) {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const response = await fetch("/lovable/email/transactional/send", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ templateName: RESTAURANT_STAFF_WELCOME_TEMPLATE, templateData: { employeeId } }),
      });
      const sent = await response.json();
      if (response.ok && sent.success) toast.success(`Välkomstmejl med länk till appen skickas till ${email}`);
      else if (sent.reason !== "already_sent") toast.warning("Personen är sparad, men välkomstmejlet kunde inte skickas. Kontrollera e-postadressen.");
    } catch {
      toast.warning("Personen är sparad, men välkomstmejlet kunde inte skickas.");
    }
  }

  async function addPerson(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const targetCompany = isLoggen && project ? restaurantCompanyId(companies ?? [], project) : companyId;
    if (!targetCompany) return toast.error(isLoggen ? "Verksamhetens företag saknas. Ladda om sidan och försök igen." : "Välj företag");
    if (savingPerson) return;
    const payload = {
      company_id: targetCompany,
      name: String(f.get("name") || "").trim(),
      personal_number: String(f.get("personal_number") || "").trim(),
      phone: String(f.get("phone") || "").trim(),
      email: String(f.get("email") || "").trim(),
      role: showCard ? joinRole(String(f.get("role") || ""), f.getAll("safety_role").map(String)) : String(f.get("role") || "").trim(),
      ...(showCard ? { id_card_number: cleanCardNumber(f.get("id_card_number")) } : {}),
    };
    if (!payload.name) return toast.error("Namn krävs");
    if (cardRequired && !payload.id_card_number) return toast.error("Kortnummer krävs i det här projektet");
    setSavingPerson(true);
    const { data: created, error } = await supabase.from("employees").insert(payload).select("id").single();
    setSavingPerson(false);
    if (error) return toast.error(error.message);
    if (isLoggen && f.get("send_welcome") === "on" && shouldOfferStaffWelcome("", payload.email)) void sendStaffWelcome(created.id, payload.email);
    setPersonOpen(false);
    setCompanyId("");
    refetchEmployees();
  }

  async function saveEditPerson(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editPerson) return;
    const f = new FormData(e.currentTarget);
    const payload = {
      name: String(f.get("name") || "").trim(),
      personal_number: String(f.get("personal_number") || "").trim(),
      phone: String(f.get("phone") || "").trim(),
      email: String(f.get("email") || "").trim(),
      role: showCard ? joinRole(String(f.get("role") || ""), f.getAll("safety_role").map(String)) : String(f.get("role") || "").trim(),
      company_id: String(f.get("company_id") || editPerson.company_id),
      ...(showCard ? { id_card_number: cleanCardNumber(f.get("id_card_number")) } : {}),
    };
    if (!payload.name) return toast.error("Namn krävs");
    if (cardRequired && !payload.id_card_number) return toast.error("Kortnummer krävs i det här projektet");
    const { error } = await supabase.from("employees").update(payload).eq("id", editPerson.id);
    if (error) return toast.error(error.message);
    if (isLoggen && shouldOfferStaffWelcome(editPerson.email, payload.email)) void sendStaffWelcome(editPerson.id, payload.email);
    setEditPerson(null);
    refetchEmployees();
  }

  async function deleteCompany(cid: string) {
    if (!(await askConfirm({ title: "Ta bort företaget?", description: "Företaget och alla personer som hör till det tas bort från projektet.", confirmLabel: "Ta bort", destructive: true }))) return;
    const { error } = await supabase.from("companies").delete().eq("id", cid);
    if (error) return toast.error(error.message);
    refetchCompanies();
    refetchEmployees();
  }

  async function deletePerson(eid: string) {
    if (!(await askConfirm({ title: "Ta bort personen?", description: "Personen tas bort från projektet.", confirmLabel: "Ta bort", destructive: true }))) return;
    const { error } = await supabase.from("employees").delete().eq("id", eid);
    if (error) return toast.error(error.message);
    refetchEmployees();
  }

  const brandNow = getSiteBrand();
  const storedBrand = (project as { site_brand?: string } | undefined)?.site_brand;
  const isConstruction = brandNow !== "pizza" && brandNow !== "personalloggen" && storedBrand !== "pizza" && storedBrand !== "personalloggen";
  const constructionApp = nativeApp && isConstruction;
  const registryExplanation = <>
    Vi kontrollerar automatiskt F-skatt, konkurs, likvidation och avregistrering för företag med svenskt org.nr mot SCB:s företagsregister, när företaget läggs till och därefter minst en gång i veckan när projektet öppnas. Registret uppdateras veckovis med uppgifter från Skatteverket och Bolagsverket. Kontrollera även F-skatten i{" "}
    <a href={SKATTEVERKET_LINKS.companyInfo.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">Skatteverkets tjänst Hämta företagsinformation</a>{" "}
    innan du betalar en faktura.
  </>;
  return (
    <div className={constructionApp ? "construction-team space-y-6" : "space-y-8"}>
      {isConstruction && project && !constructionApp && <ProjectQualityCheck projectId={id} />}
      {/* Companies */}
      {!isLoggen && <section aria-label="Företag">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold flex min-w-0 items-center gap-2">
            <Building2 className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="truncate">Företag</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">

          <ImportTeamDialog
            projectId={id}
            compact={constructionApp}
            onImported={() => {
              refetchCompanies();
              refetchEmployees();
            }}
          />
          <Dialog open={companyOpen} onOpenChange={setCompanyOpen}>
            <DialogTrigger asChild>
              <Button size="sm" variant={constructionApp ? "default" : "outline"}><Plus className="h-4 w-4 mr-1.5" />Lägg till företag</Button>
            </DialogTrigger>

            <FormDialogContent>
              <DialogHeader><DialogTitle>Nytt företag</DialogTitle></DialogHeader>
              <form onSubmit={addCompany} className="space-y-3">
                {isConstruction ? (
                  <OrgNrCompanyFields nameLabel="Företagsnamn" nameRequired />
                ) : (
                  <>
                    <div className="space-y-1.5"><Label>Företagsnamn *</Label><Input name="name" required /></div>
                    <div className="space-y-1.5"><Label>Org.nummer</Label><Input name="org_nr" /></div>
                  </>
                )}
                <div className="space-y-1.5"><Label>Kontaktperson</Label><Input name="contact_person" /></div>
                <div className="space-y-1.5"><Label>Telefon</Label><Input name="phone" /></div>
                {isBygg && (
                  <a href="https://id06.se/vara-tjanster/foretagskoll/" target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 inline-block">Kontrollera mot ID06 (valfritt)</a>
                )}
                <DialogFooter><CtaPill type="submit" size="sm">Spara</CtaPill></DialogFooter>
              </form>
            </FormDialogContent>
          </Dialog>
          </div>
        </div>
        {isConstruction && (constructionApp ? <details className="mb-3 text-xs text-muted-foreground leading-relaxed"><summary className="cursor-pointer py-2 font-medium">Så kontrolleras företag</summary><p className="pb-2">{registryExplanation}</p></details> : <p className="mb-3 text-xs text-muted-foreground leading-relaxed">{registryExplanation}</p>)}


        {loadingCompanies ? (
          <p className="text-sm text-muted-foreground">Laddar…</p>
        ) : !companies || companies.length === 0 ? (
          <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-6 text-center">
            {getSiteBrand() === "pizza" ? "Inga företag än. Lägg till företaget som driver pizzerian." : getSiteBrand() === "personalloggen" ? "Inga företag än. Lägg till företaget som driver verksamheten." : "Inga företag än. Lägg till huvudentreprenör och underentreprenörer som arbetar på projektet."}
          </p>
        ) : (
          <div className="border border-border rounded-md bg-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Namn</th>
                  <th className="px-4 py-2.5 hidden sm:table-cell">Org.nr</th>
                  <th className="px-4 py-2.5 hidden sm:table-cell">Kontakt</th>
                  <th className="px-4 py-2.5 text-right">Åtgärd</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {companies.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1">
                        <span className="font-medium break-words">{c.name}</span>
                        {registryEnabled && <CompanyRegistryStatus companyName={c.name} checking={checkingRegistry} check={registryById.get(c.id)} />}
                      </span>
                      <span className="block text-xs text-muted-foreground sm:hidden">{c.org_nr || "Org.nr saknas"}</span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{c.org_nr || "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{c.contact_person || "—"}</td>
                    <td className="px-2 py-3 text-right whitespace-nowrap sm:px-4">
                      {registryEnabled && c.org_nr && registryById.get(c.id)?.status !== "not_checkable" && <Button variant="ghost" size="sm" onClick={() => void recheckCompany(c.id)} aria-label="Kontrollera F-skatt och företagsstatus igen" title="Kontrollera igen"><RefreshCw className="h-4 w-4" /></Button>}
                      <Button variant="ghost" size="sm" onClick={() => setEditCompany(c as CompanyRow)} aria-label="Redigera"><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => deleteCompany(c.id)} aria-label="Ta bort"><Trash2 className="h-4 w-4" /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>}

      {/* People */}
      <section aria-label={isLoggen ? "Personal" : "Personer"}>
        <div className="restaurant-page-heading restaurant-team-heading mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold flex min-w-0 items-center gap-2">
            <User className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{isLoggen ? "Personal" : "Personer"}</span>
          </h2>

          <div className="flex items-center gap-1">
          {isConstruction && project && <AdminPhonebookDialog employees={(employees ?? []) as EmployeeRow[]} phonebookEnabled={(project as { phonebook_enabled?: boolean }).phonebook_enabled === true} />}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8" aria-label="Fler val"><MoreVertical className="h-4 w-4" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem disabled={isLoggen ? loadingCompanies || !project : !companies?.length} onSelect={() => setIdScanOpen(true)}><ScanLine className="h-4 w-4 mr-2" />ID-skanning</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <IdScanDialog open={idScanOpen} onOpenChange={setIdScanOpen}
            onResult={(r) => { setPrefill((p) => ({ name: r.name, personalNumber: r.personalNumber, key: p.key + 1 })); setPersonOpen(true); }} />
          <Dialog open={personOpen} onOpenChange={(o) => { setPersonOpen(o); if (!o) setPrefill((p) => ({ name: "", personalNumber: "", key: p.key + 1 })); }}>
            <DialogTrigger asChild>
              {constructionApp ? <Button size="sm" disabled={!companies?.length}><Plus className="h-4 w-4" />Lägg till person</Button> : <CtaPill size="sm" aria-label={isLoggen ? "Lägg till personal" : "Lägg till person"} disabled={isLoggen ? loadingCompanies || !project : !companies?.length} leftIcon={<Plus className="h-3.5 w-3.5" />}>{isLoggen ? nativeApp ? "Lägg till" : "Lägg till personal" : "Lägg till person"}</CtaPill>}
            </DialogTrigger>
            <FormDialogContent style={formViewport} className={isLoggen ? "flex h-[min(88dvh,38rem)] max-h-[calc(100dvh-1rem)] flex-col gap-0 overflow-hidden p-0" : undefined}>
              <DialogHeader className={isLoggen ? "shrink-0 border-b border-border px-4 py-4 pr-12 text-left" : "pr-8"}>
                <div className="flex items-center justify-between gap-2">
                  <DialogTitle>{isLoggen ? "Lägg till personal" : "Ny person"}</DialogTitle>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button type="button" variant="ghost" size="icon" className="h-8 w-8" aria-label="Fler val i formuläret"><MoreVertical className="h-4 w-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setIdScanOpen(true)}><ScanLine className="h-4 w-4 mr-2" />ID-skanning</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </DialogHeader>
              <form onSubmit={addPerson} className={isLoggen ? "flex min-h-0 flex-1 flex-col" : "space-y-3"}>
                <div className={isLoggen ? "min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 [&_input]:text-base" : "contents"}>
                {!isLoggen && <div className="space-y-1.5">
                  <Label>Företag *</Label>
                  <Select value={companyId} onValueChange={setCompanyId}>
                    <SelectTrigger><SelectValue placeholder="Välj företag" /></SelectTrigger>
                    <SelectContent>
                      {companies?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>}
                <div className="space-y-1.5"><Label>Namn *</Label><Input key={`n${prefill.key}`} name="name" required defaultValue={prefill.name} /></div>
                <div className="space-y-1.5"><Label>Personnummer</Label><Input key={`p${prefill.key}`} name="personal_number" defaultValue={prefill.personalNumber} /></div>
                <div className="space-y-1.5"><Label>Telefon</Label><Input name="phone" type="tel" /></div>
                <div className="space-y-1.5"><Label>E-post</Label><Input name="email" type="email" /></div>
                {isLoggen && (
                  <label className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-2.5 text-sm">
                    <input type="checkbox" name="send_welcome" defaultChecked className="mt-0.5 h-5 w-5 shrink-0 accent-primary" />
                    <span>
                      Skicka välkomstmejl med länk till appen
                      <span className="block text-xs text-muted-foreground">Går till e-postadressen ovan. Personen loggar in med samma adress och ser sina pass.</span>
                    </span>
                  </label>
                )}
                <div className="space-y-1.5"><Label>Roll</Label><Input name="role" placeholder={isLoggen ? "t.ex. Kock eller servitör" : "t.ex. Snickare"} /></div>
                {showCard && <SafetyRoleChecks />}
                {showCard && <CardNumberField required={cardRequired} />}
                {isBygg && (
                  <a href="https://id06.se/vara-tjanster/kortkollen/" target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 inline-block">Kontrollera mot ID06 (valfritt)</a>
                )}
                </div>
                <DialogFooter className={isLoggen ? "shrink-0 border-t border-border px-4 py-3" : undefined}><CtaPill type="submit" size="sm" disabled={savingPerson} className={isLoggen ? "w-full justify-center" : undefined}>{savingPerson ? "Sparar…" : "Spara"}</CtaPill></DialogFooter>
              </form>
            </FormDialogContent>
          </Dialog>
          </div>
        </div>

        {!isLoggen && !companies?.length ? (
          <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-6 text-center">
            Lägg till företag först innan du registrerar personer.
          </p>
        ) : loadingEmployees ? (
          <p className="text-sm text-muted-foreground">Laddar…</p>
        ) : !employees || employees.length === 0 ? (
          <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-6 text-center">Inga personer än.</p>
        ) : (
          <div className="border border-border rounded-md bg-card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5">Namn</th>
                  <th className="px-4 py-2.5">Roll</th>
                  {!isLoggen && <th className="px-4 py-2.5">Företag</th>}
                  <th className="px-4 py-2.5 text-right">Åtgärd</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {employees.map((e: any) => (
                  <tr key={e.id}>
                    <td className="px-4 py-3 font-medium">
                      {e.name}
                      {showCard && e.id_card_number && <span className="block text-xs font-normal text-muted-foreground">Kortnr (ID06): {e.id_card_number} · <a href="https://id06.se/vara-tjanster/kortkollen/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">Kortkollen ↗</a></span>}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{showCard ? <RoleCell role={e.role} /> : e.role || "—"}</td>
                    {!isLoggen && <td className="px-4 py-3 text-muted-foreground">{e.companies?.name}</td>}
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="sm" onClick={() => setEditPerson(e as EmployeeRow)} aria-label="Redigera"><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => deletePerson(e.id)} aria-label="Ta bort"><Trash2 className="h-4 w-4" /></Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {constructionApp && project && <ProjectQualityCheck projectId={id} compact />}

      {/* Edit company dialog */}
      <Dialog open={!!editCompany} onOpenChange={(o) => !o && setEditCompany(null)}>
        <FormDialogContent>
          <DialogHeader><DialogTitle>Redigera företag</DialogTitle></DialogHeader>
          {editCompany && (
            <form onSubmit={saveEditCompany} className="space-y-3">
              {isConstruction ? (
                <OrgNrCompanyFields key={editCompany.id} nameLabel="Företagsnamn" nameRequired defaultOrgNr={editCompany.org_nr ?? ""} defaultName={editCompany.name} hideHelp replaceSavedNameOnOrgEdit />
              ) : (
                <>
                  <div className="space-y-1.5"><Label>Företagsnamn *</Label><Input name="name" defaultValue={editCompany.name} required /></div>
                  <div className="space-y-1.5"><Label>Org.nummer</Label><Input name="org_nr" defaultValue={editCompany.org_nr ?? ""} /></div>
                </>
              )}
              <div className="space-y-1.5"><Label>Kontaktperson</Label><Input name="contact_person" defaultValue={editCompany.contact_person ?? ""} /></div>
              <div className="space-y-1.5"><Label>Telefon</Label><Input name="phone" defaultValue={editCompany.phone ?? ""} /></div>
              <DialogFooter><CtaPill type="submit" size="sm">Spara</CtaPill></DialogFooter>
            </form>
          )}
        </FormDialogContent>
      </Dialog>

      {/* Edit person dialog */}
      <Dialog open={!!editPerson} onOpenChange={(o) => !o && setEditPerson(null)}>
        <FormDialogContent style={formViewport} className={isLoggen ? "flex h-[min(88dvh,38rem)] max-h-[calc(100dvh-1rem)] flex-col gap-0 overflow-hidden p-0" : undefined}>
          <DialogHeader className={isLoggen ? "shrink-0 border-b border-border px-4 py-4 text-left" : undefined}><DialogTitle>Redigera person</DialogTitle></DialogHeader>
          {editPerson && (
            <EditPersonForm
              key={editPerson.id}
              isLoggen={isLoggen}
              showCard={showCard}
              cardRequired={cardRequired}
              employee={editPerson}
              companies={companies ?? []}
              onSubmit={saveEditPerson}
            />
          )}
        </FormDialogContent>
      </Dialog>
    </div>
  );
}

function CardNumberField({ defaultValue = "", required = false }: { defaultValue?: string; required?: boolean }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor="id_card_number">{required ? `${CARD_NUMBER_LABEL} *` : "Kortnummer (ID06)"}</Label>
      <Input id="id_card_number" name="id_card_number" maxLength={40} inputMode="text" autoComplete="off" placeholder="T.ex. 123456789" defaultValue={defaultValue} required={required} />
      <p className="text-xs text-muted-foreground">{required ? "Krävs i det här projektet för er interna kontroll av behörighetskort. Ingår inte i personalliggaren." : "Frivillig uppgift för er interna uppföljning av behörighetskort. Ingår inte i personalliggaren."}</p>
    </div>
  );
}

function SafetyRoleChecks({ defaults = [] }: { defaults?: string[] }) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-medium">Ansvar på arbetsplatsen (valfritt)</legend>
      <div className="flex flex-wrap gap-x-4 gap-y-1.5">
        {SAFETY_ROLES.map((r) => (
          <label key={r} className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" name="safety_role" value={r} defaultChecked={defaults.includes(r)} className="h-4 w-4 accent-primary" />
            {r}
          </label>
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">Visas med märkning och överst i telefonboken för incheckade.</p>
    </fieldset>
  );
}

function RoleCell({ role }: { role: string | null }) {
  const { base, tags } = splitRole(role);
  if (!base && !tags.length) return <>—</>;
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {tags.map((t) => <span key={t} className="rounded bg-primary/10 px-1.5 py-0.5 text-[11px] font-semibold text-primary">{t}</span>)}
      {base}
    </span>
  );
}

function EditPersonForm({
  isLoggen,
  showCard,
  cardRequired,
  employee,
  companies,
  onSubmit,
}: {
  isLoggen: boolean;
  showCard: boolean;
  cardRequired: boolean;
  employee: EmployeeRow;
  companies: { id: string; name: string }[];
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}) {
  const [companyId, setCompanyId] = useState(employee.company_id);
  return (
    <form onSubmit={onSubmit} className={isLoggen ? "flex min-h-0 flex-1 flex-col" : "space-y-3"}>
      <div className={isLoggen ? "min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain px-4 py-4 [&_input]:text-base" : "contents"}>
      {!isLoggen && <div className="space-y-1.5">
        <Label>Företag</Label>
        <Select value={companyId} onValueChange={setCompanyId}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {companies.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <input type="hidden" name="company_id" value={companyId} readOnly />
      </div>}
      <div className="space-y-1.5"><Label>Namn *</Label><Input name="name" defaultValue={employee.name} required /></div>
      <div className="space-y-1.5"><Label>Personnummer</Label><Input name="personal_number" defaultValue={employee.personal_number ?? ""} /></div>
      <div className="space-y-1.5"><Label>Telefon</Label><Input name="phone" defaultValue={employee.phone ?? ""} /></div>
      <div className="space-y-1.5"><Label>E-post</Label><Input name="email" type="email" defaultValue={employee.email ?? ""} /></div>
      <div className="space-y-1.5"><Label>Roll</Label><Input name="role" defaultValue={showCard ? splitRole(employee.role).base : employee.role ?? ""} /></div>
      {showCard && <SafetyRoleChecks defaults={splitRole(employee.role).tags} />}
      {showCard && <CardNumberField required={cardRequired} defaultValue={employee.id_card_number ?? ""} />}
      {showCard && <a href="https://id06.se/vara-tjanster/kortkollen/" target="_blank" rel="noopener noreferrer" className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 inline-block">Kontrollera mot ID06 (valfritt)</a>}
      </div>
      <DialogFooter className={isLoggen ? "shrink-0 border-t border-border px-4 py-3" : undefined}><CtaPill type="submit" size="sm" className={isLoggen ? "w-full justify-center" : undefined}>Spara</CtaPill></DialogFooter>
    </form>
  );
}
