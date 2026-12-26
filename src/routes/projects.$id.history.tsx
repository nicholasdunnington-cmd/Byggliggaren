import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { fetchCheckIns, fetchEmployees, fetchProject, fetchCheckInAudits } from "@/lib/queries";
import { formatDateTime } from "@/lib/presence";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CtaPill } from "@/components/CtaPill";
import { Download, Pencil, Plus, History as HistoryIcon, MapPin } from "lucide-react";
import { exportCsv, exportPdf } from "@/lib/export";
import { supabase } from "@/integrations/supabase/client";
import { FormDialogContent } from "@/components/FormDialogContent";
import { Dialog, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { locationStatus } from "@/lib/location.types";
import type { CheckInWithLocation, ProjectWithLocation } from "@/lib/location.types";
import { useServerFn } from "@tanstack/react-start";
import { getAttendanceReport } from "@/lib/attendance.functions";
import { stockholmInput, stockholmIso } from "@/lib/attendance-time";
import { getSiteBrand } from "@/lib/site-brand";

export const Route = createFileRoute("/projects/$id/history")({
  head: () => {
    const brand = getSiteBrand() === "personalloggen" ? "Restaurangboken" : getSiteBrand() === "pizza" ? "Pizzaregistret" : "Byggliggaren";
    const title = `Stämplingshistorik – ${brand}`; const description = "Projektets stämplingar och spårbara rättelser med revisionshistorik.";
    return { meta: [{title},{name:"description",content:description},{property:"og:title",content:title},{property:"og:description",content:description},{property:"og:type",content:"website"},{name:"twitter:card",content:"summary"},{name:"robots",content:"noindex"}] };
  },
  component: History,
});

type Row = CheckInWithLocation & {
  employees?: { name: string; personal_number?: string | null; role: string | null; companies?: { name: string; org_nr?: string | null } | null } | null;
};

type Audit = {
  id: string;
  edited_by: string;
  old_ts: string | null;
  new_ts: string;
  old_type: string | null;
  new_type: string;
  reason: string;
  action: "edit" | "create";
  created_at: string;
};

function toLocalInput(iso: string) {
  return stockholmInput(iso);
}

function LocationCell({ row, project }: { row: Row; project: ProjectWithLocation | undefined }) {
  if (!row.lat || !row.lng) {
    return <span className="text-muted-foreground">—</span>;
  }
  const status = project ? locationStatus(row, project) : "unknown";
  const mapsUrl = `https://www.google.com/maps?q=${row.lat},${row.lng}`;
  return (
    <a
      href={mapsUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 text-xs hover:underline"
      title={`${row.lat.toFixed(5)}, ${row.lng.toFixed(5)}${row.location_accuracy ? ` (±${Math.round(row.location_accuracy)} m)` : ""}`}
    >
      <MapPin className={`h-3.5 w-3.5 ${status === "offsite" ? "text-destructive" : status === "onsite" ? "text-success" : "text-muted-foreground"}`} />
      {status === "offsite" ? "Utanför området" : status === "onsite" ? "Inom området" : `${row.lat.toFixed(4)}, ${row.lng.toFixed(4)}`}
    </a>
  );
}

function History() {
  const { id } = useParams({ from: "/projects/$id/history" });
  const qc = useQueryClient();
  const getReport = useServerFn(getAttendanceReport);
  const { data: report } = useQuery({queryKey:["attendance-report",id],queryFn:() => getReport({data:{projectId:id}})});
  const { data: rawData } = useQuery({ queryKey: ["checkins", id], queryFn: () => fetchCheckIns(id) });
  const { data: rawProject } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const { data: exportAudits, isPending: auditsPending, error: auditsError } = useQuery({ queryKey: ["checkin-audits-project", id], queryFn: () => fetchCheckInAudits(id) });
  const project = rawProject as unknown as ProjectWithLocation | undefined;
  const [date, setDate] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);
  const [adding, setAdding] = useState(false);

  const rows = useMemo(() => {
    const list = (rawData ?? []) as Row[];
    if (!date) return list;
    return list.filter((r) => r.ts.startsWith(date));
  }, [rawData, date]);

  return (
    <div>
      <div className="restaurant-page-heading restaurant-history-heading flex items-center justify-between mb-4 gap-3 flex-wrap">
        <h2 className="text-lg font-semibold">Historik</h2>
        <div className="flex items-center gap-2 flex-wrap">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-auto" />
          {report?.canEdit && <Button variant="outline" size="sm" onClick={() => setAdding(true)}><Plus className="h-4 w-4 mr-1.5" />Lägg till</Button>}
          <Button disabled={!rawProject || !rawData || auditsPending || !!auditsError} variant="outline" size="sm" onClick={() => exportCsv(rows, {project:rawProject, audits:exportAudits, period:date || "Hela historiken"})}><Download className="h-4 w-4 mr-1.5" />CSV</Button>
          <Button disabled={!rawProject || !rawData || auditsPending || !!auditsError} variant="outline" size="sm" onClick={() => exportPdf(rows, {project:rawProject, audits:exportAudits, period:date || "Hela historiken"})}><Download className="h-4 w-4 mr-1.5" />PDF</Button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground mb-3">Alla tider visas i svensk tid (CET/CEST).</p>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground border border-dashed border-border rounded-md p-8 text-center">Inga registreringar.</p>
      ) : (
        <div className="border border-border rounded-md bg-card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Tid (svensk tid)</th>
                <th className="px-4 py-2.5">Namn</th>
                <th className="px-4 py-2.5">Företag</th>
                <th className="px-4 py-2.5">Typ</th>
                <th className="px-4 py-2.5">Plats</th>
                <th className="px-4 py-2.5 w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2.5 font-mono text-xs">{formatDateTime(r.ts)}</td>
                  <td className="px-4 py-2.5">{r.employees?.name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{r.employees?.companies?.name}</td>
                  <td className="px-4 py-2.5">
                    <span className={r.type === "in" ? "text-success font-medium" : "text-destructive font-medium"}>
                      {r.type === "in" ? "IN" : "UT"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <LocationCell row={r} project={project} />
                  </td>
                  <td className="px-4 py-2.5">
                    {report?.canEdit && <Button variant="ghost" size="icon"
                      onClick={() => setEditing(r)}
                      className="text-muted-foreground hover:text-foreground inline-flex items-center"
                      aria-label="Justera"
                      title="Justera"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <EditDialog
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ["checkins", id] });
            qc.invalidateQueries({ queryKey: ["attendance-report", id] });
            setEditing(null);
          }}
        />
      )}

      {adding && (
        <AddDialog
          projectId={id}
          onClose={() => setAdding(false)}
          onSaved={() => {
            qc.invalidateQueries({ queryKey: ["checkins", id] });
            qc.invalidateQueries({ queryKey: ["attendance-report", id] });
            setAdding(false);
          }}
        />
      )}
    </div>
  );
}

function EditDialog({ row, onClose, onSaved }: { row: Row; onClose: () => void; onSaved: () => void }) {
  const [ts, setTs] = useState(toLocalInput(row.ts));
  const [type, setType] = useState<"in" | "out">(row.type as "in" | "out");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: audits } = useQuery({
    queryKey: ["checkin-audits", row.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("check_in_audits" as any)
        .select("*")
        .eq("check_in_id", row.id)
        .order("created_at", { ascending: false }).order("id", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Audit[];
    },
  });

  async function save() {
    if (!reason.trim()) {
      toast.error("Ange en anledning för revisionsspår.");
      return;
    }
    setSaving(true);
    let newIso: string;
    try { newIso = stockholmIso(ts); } catch(e) { setSaving(false);toast.error(e instanceof Error ? e.message : "Ogiltig tid."); return; }
    const { error } = await supabase.rpc("edit_check_in_checked" as any, {
      _check_in_id: row.id,
      _expected_ts: row.ts,
      _expected_type: row.type,
      _expected_audit_id: audits?.[0]?.id ?? null,
      _new_ts: newIso,
      _new_type: type,
      _reason: reason.trim(),
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Stämpling uppdaterad.");
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <FormDialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Justera stämpling</DialogTitle>
          <DialogDescription>
            {row.employees?.name ?? "Anställd"} – {row.employees?.companies?.name ?? ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="ts">Tidpunkt (svensk tid)</Label>
            <Input id="ts" type="datetime-local" value={ts} onChange={(e) => setTs(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="type">Typ</Label>
            <Select value={type} onValueChange={(v) => setType(v as "in" | "out")}>
              <SelectTrigger id="type"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="in">IN</SelectItem>
                <SelectItem value="out">UT</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reason">Anledning <span className="text-destructive">*</span></Label>
            <Textarea
              id="reason"
              placeholder="T.ex. glömd utstämpling, fel typ vald, ..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
            />
          </div>

          {audits && audits.length > 0 && (
            <div className="border border-border rounded-md p-3 bg-surface">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground uppercase mb-2">
                <HistoryIcon className="h-3.5 w-3.5" /> Revisionslogg ({audits.length})
              </div>
              <ul className="space-y-2 text-xs max-h-40 overflow-y-auto">
                {audits.map((a) => (
                  <li key={a.id} className="border-l-2 border-border pl-2">
                    <div className="font-mono text-[11px] text-muted-foreground">{formatDateTime(a.created_at)}</div>
                    <div>
                      {a.old_ts && a.old_type
                        ? <>{formatDateTime(a.old_ts)} ({a.old_type.toUpperCase()}) → <strong>{formatDateTime(a.new_ts)} ({a.new_type.toUpperCase()})</strong></>
                        : <><span className="text-muted-foreground">Skapad: </span><strong>{formatDateTime(a.new_ts)} ({a.new_type.toUpperCase()})</strong></>}
                    </div>
                    {a.reason && <div className="text-muted-foreground italic">"{a.reason}"</div>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Avbryt</Button>
          <CtaPill onClick={save} disabled={saving} size="sm">{saving ? "Sparar..." : "Spara"}</CtaPill>
        </DialogFooter>
      </FormDialogContent>
    </Dialog>
  );
}

type Employee = { id: string; name: string; companies?: { name: string } | null };

function AddDialog({ projectId, onClose, onSaved }: { projectId: string; onClose: () => void; onSaved: () => void }) {
  const [ts, setTs] = useState(toLocalInput(new Date().toISOString()));
  const [type, setType] = useState<"in" | "out">("in");
  const [reason, setReason] = useState("");
  const [employeeId, setEmployeeId] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const { data: employees } = useQuery({
    queryKey: ["employees", projectId],
    queryFn: () => fetchEmployees(projectId) as Promise<Employee[]>,
  });

  async function save() {
    if (!employeeId) {
      toast.error("Välj en person.");
      return;
    }
    if (!reason.trim()) {
      toast.error("Ange en anledning för revisionsspår.");
      return;
    }
    setSaving(true);
    let iso: string;
    try { iso = stockholmIso(ts); } catch(e) {setSaving(false);toast.error(e instanceof Error ? e.message : "Ogiltig tid.");return;}
    const { error } = await supabase.rpc("add_check_in" as any, {
      _project_id: projectId,
      _employee_id: employeeId,
      _ts: iso,
      _type: type,
      _reason: reason.trim(),
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Stämpling tillagd.");
    onSaved();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <FormDialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Lägg till stämpling i efterhand</DialogTitle>
          <DialogDescription>
            Endast projektägare/admin. Åtgärden loggas i revisionsspåret.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="emp">Person</Label>
            <Select value={employeeId} onValueChange={setEmployeeId}>
              <SelectTrigger id="emp"><SelectValue placeholder="Välj person" /></SelectTrigger>
              <SelectContent>
                {(employees ?? []).map((e) => (
                  <SelectItem key={e.id} value={e.id}>
                    {e.name}{e.companies?.name ? ` — ${e.companies.name}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ts2">Tidpunkt (svensk tid)</Label>
            <Input id="ts2" type="datetime-local" value={ts} onChange={(e) => setTs(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="type2">Typ</Label>
            <Select value={type} onValueChange={(v) => setType(v as "in" | "out")}>
              <SelectTrigger id="type2"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="in">IN</SelectItem>
                <SelectItem value="out">UT</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reason2">Anledning <span className="text-destructive">*</span></Label>
            <Textarea
              id="reason2"
              placeholder="T.ex. glömd stämpling, manuell justering, ..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Avbryt</Button>
          <CtaPill onClick={save} disabled={saving} size="sm">{saving ? "Sparar..." : "Lägg till"}</CtaPill>
        </DialogFooter>
      </FormDialogContent>
    </Dialog>
  );
}
