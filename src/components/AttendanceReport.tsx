import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getAttendanceReport, confirmAttendanceIssue } from "@/lib/attendance.functions";
import { type AttendanceRow } from "@/lib/attendance-data";
import { type AttendanceIssue } from "@/lib/attendance-analysis";
import { stockholmInput, stockholmIso } from "@/lib/attendance-time";
import { formatDateTime } from "@/lib/presence";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Check, Pencil, Plus, Download, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

const labels: Record<AttendanceIssue["kind"],string> = { missing_in: "Saknad incheckning", missing_out: "Saknad utcheckning", duplicate_in: "Upprepad incheckning", duplicate_out: "Upprepad utcheckning", long_shift: "Pass över 16 timmar" };
type Correction = { row: AttendanceRow; adding: boolean; type: "in" | "out"; expectedAuditId: string | null };
export function AttendanceReport({ projectId, from, to }: { projectId: string; from: string; to: string }) {
  const fetchReport = useServerFn(getAttendanceReport);
  const confirm = useServerFn(confirmAttendanceIssue);
  const qc = useQueryClient();
  const { data, error, isPending } = useQuery({ queryKey: ["attendance-report",projectId], queryFn: () => fetchReport({ data: { projectId } }), refetchInterval: 60000 });
  const [expanded, setExpanded] = useState<string | null>(null);
  const [correction,setCorrection] = useState<Correction | null>(null);
  const [review,setReview] = useState<AttendanceIssue | null>(null);
  const [reason,setReason] = useState("");
  const [saving,setSaving] = useState(false);
  const [showHistory,setShowHistory] = useState(false);
  const issues = (data?.issues ?? []).filter(i => i.date >= from && i.date <= to);
  const refresh = async () => {
    await Promise.all(["attendance-report","hours","schema-worked","checkins","checkin-audits-project"].map(key => qc.invalidateQueries({ queryKey: [key, projectId] })));
  };
  function edit(eventId: string, adding = false, type?: "in" | "out") {
    const row = data?.rows.find(r => r.id === eventId);
    if (!row) return;
    const chain = (data?.audits ?? []).filter(a => a.check_in_id === row.id).sort((a,b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
    setCorrection({ row, adding, type: type ?? (row.type === "in" ? "in" : "out"), expectedAuditId: chain[0]?.id ?? null });
  }
  async function saveReview() {
    if (!review || !reason.trim() || saving) return;
    setSaving(true);
    try {
      await confirm({ data: { projectId, fingerprint: review.key, reason } });
      await refresh(); setReview(null); setReason(""); toast.success("Granskningen är sparad med logg.");
    } catch(e) { toast.error(e instanceof Error ? e.message : "Kunde inte spara."); }
    finally { setSaving(false); }
  }
  function exportIssues() {
    if (!data) return;
    const esc = (v: string) => `"${(/^[=+@\-\t\r]/.test(v) ? "'" + v : v).replace(/"/g,'""')}"`;
    const lines = issues.map(i => [data.projectName,data.rows.find(r => r.employee_id === i.employee_id)?.employees?.name ?? i.employee_id,i.date,labels[i.kind],i.events.map(e => `${e.type}: ${formatDateTime(e.ts)}`).join(" / "),i.reviewed ? "Granskad" : "Ej granskad",data.reviews.filter(r => r.fingerprint === i.key).map(r => `${r.created_at} · ${r.reviewed_by} · ${r.reason}`).join(" / ")].map(esc).join(";"));
    const url = URL.createObjectURL(new Blob(["\uFEFFProjekt;Person;Datum;Avvikelse;Stämplingar;Status;Granskningslogg\n"+lines.join("\n")],{type:"text/csv;charset=utf-8"}));
    const a = document.createElement("a"); a.href=url; a.download=`avvikelser_${from}_${to}.csv`; a.click(); URL.revokeObjectURL(url);
  }
  if (isPending) return <p className="text-sm text-muted-foreground">Laddar avvikande pass…</p>;
  if (error || !data) return <p role="alert" className="text-sm text-destructive">Kunde inte hämta avvikelser och rättelselogg.</p>;
  return <section className="space-y-4">
    <div className="flex flex-wrap justify-between gap-3 items-center"><h3 className="font-semibold">Avvikande pass · {issues.length}</h3><div className="flex gap-2"><Button variant="outline" onClick={() => setShowHistory(!showHistory)} aria-expanded={showHistory}>Rättelselogg</Button><Button variant="outline" onClick={exportIssues} disabled={!issues.length}><Download className="size-4 mr-2"/>CSV</Button></div></div>
    {issues.some(i => i.blocking && !i.reviewed) && <p role="status" className="text-sm text-destructive">Olösta pass ingår inte i summerade timmar. Slutligt löneunderlag är spärrat tills passen granskats.</p>}
    {!issues.length && <p className="text-sm text-muted-foreground">Inga avvikande pass hittades under perioden.</p>}
    <div className="divide-y divide-border">{issues.map(issue => {
      const person = data.rows.find(r => r.employee_id === issue.employee_id)?.employees?.name ?? "Okänd person";
      const audits = data.audits.filter(a => issue.events.some(e => e.id === a.check_in_id));
      return <div key={issue.key} className="py-3">
        <Button variant="ghost" className="h-auto w-full justify-between text-left px-0" onClick={() => setExpanded(expanded === issue.key ? null : issue.key)} aria-expanded={expanded === issue.key}><span className="min-w-0 whitespace-normal"><span className="block font-medium">{person} · {issue.date}</span><span className="block text-xs text-muted-foreground">{labels[issue.kind]} · {issue.reviewed ? "Granskad" : issue.blocking ? "Behöver åtgärdas" : "Verkningslös dubbelstämpling"}</span></span><ChevronDown className="size-4 shrink-0"/></Button>
        {expanded === issue.key && <div className="mt-3 space-y-3">
          {issue.events.map(e => <div key={e.id} className="flex flex-wrap gap-2 justify-between items-center text-sm"><span>{e.type.toUpperCase()} · {formatDateTime(e.ts)}</span>{data.canEdit && <Button size="sm" variant="outline" onClick={() => edit(e.id)}><Pencil className="size-3 mr-2"/>Justera</Button>}</div>)}
          {data.canEdit && <div className="flex flex-wrap gap-2">{(issue.kind === "missing_in" || issue.kind === "missing_out") ? <Button size="sm" variant="outline" onClick={() => edit(issue.events[0].id,true,issue.kind === "missing_in" ? "in" : "out")}><Plus className="size-3 mr-2"/>Komplettera stämpling</Button> : !issue.reviewed && <Button size="sm" variant="outline" onClick={() => {setReason("");setReview(issue);}}><Check className="size-3 mr-2"/>{issue.kind === "long_shift" ? "Bekräfta att passet stämmer" : "Markera som granskad"}</Button>}</div>}
          {audits.map(a => <div key={a.id} className="text-xs border-l-2 border-border pl-3"><p>{formatDateTime(a.created_at)} · {a.editor_name ?? a.edited_by}</p><p>{a.old_ts ? `${formatDateTime(a.old_ts)} (${a.old_type}) → ` : "Tillagd: "}{formatDateTime(a.new_ts)} ({a.new_type})</p><p>{a.reason}</p></div>)}
          {data.reviews.filter(r => r.fingerprint === issue.key).map(r => <p key={r.id} className="text-xs text-muted-foreground">Granskad {formatDateTime(r.created_at)} · {r.reviewed_by} · {r.reason}</p>)}
        </div>}
      </div>;
    })}</div>
    {showHistory && <div className="border-t border-border pt-4 space-y-3"><h4 className="font-medium">Rättelselogg för projektet</h4>{!data.audits.length && !data.reviews.length && <p className="text-sm text-muted-foreground">Inga rättelser eller granskningar.</p>}{data.audits.map(a => <div key={a.id} className="text-xs border-l-2 border-border pl-3"><p className="font-medium">{data.rows.find(r => r.id === a.check_in_id)?.employees?.name ?? a.check_in_id}</p><p>{formatDateTime(a.created_at)} · {a.editor_name ?? a.edited_by}</p><p>{a.old_ts ? `${formatDateTime(a.old_ts)} (${a.old_type}) → ` : "Tillagd: "}{formatDateTime(a.new_ts)} ({a.new_type})</p><p>{a.reason}</p></div>)}{data.reviews.map(r => <p key={r.id} className="text-xs">Granskning · {formatDateTime(r.created_at)} · {r.reviewed_by} · {r.reason}</p>)}</div>}
    {correction && <CorrectionDialog projectId={projectId} correction={correction} onClose={() => setCorrection(null)} onSaved={async () => { await refresh(); setCorrection(null); }} />}
    <Dialog open={!!review} onOpenChange={o => !o && !saving && setReview(null)}><DialogContent><DialogHeader><DialogTitle>Bekräfta granskning</DialogTitle><DialogDescription>{review?.kind === "long_shift" ? "Bekräfta endast om hela det registrerade passet är korrekt arbetstid." : "Den extra stämplingen är verkningslös i timberäkningen. Originalet finns kvar."}</DialogDescription></DialogHeader><Label htmlFor="review-reason">Anledning</Label><Textarea id="review-reason" value={reason} onChange={e => setReason(e.target.value)} maxLength={2000}/><DialogFooter><Button variant="outline" disabled={saving} onClick={() => setReview(null)}>Avbryt</Button><Button disabled={!reason.trim() || saving} onClick={saveReview}>{saving ? "Sparar…" : "Spara granskning"}</Button></DialogFooter></DialogContent></Dialog>
  </section>;
}

function CorrectionDialog({ projectId, correction, onClose, onSaved }: { projectId: string; correction: Correction; onClose: () => void; onSaved: () => Promise<void> }) {
  const [value,setValue] = useState(stockholmInput(correction.row.ts));
  const [type,setType] = useState(correction.type);
  const [offset,setOffset] = useState<"auto"|"summer"|"winter">("auto");
  const [reason,setReason] = useState("");
  const [saving,setSaving] = useState(false);
  async function save() {
    if (saving || !reason.trim()) return;
    setSaving(true);
    try {
      const iso = stockholmIso(value,offset);
      // SQL accepts NULL for the first revision; generated RPC types mark all UUID args required.
      const result = correction.adding ? await supabase.rpc("add_check_in",{ _project_id: projectId,_employee_id: correction.row.employee_id,_ts: iso,_type: type,_reason: reason.trim() }) : await supabase.rpc("edit_check_in_checked",{ _check_in_id: correction.row.id,_expected_ts: correction.row.ts,_expected_type: correction.row.type,_expected_audit_id: correction.expectedAuditId,_new_ts: iso,_new_type: type,_reason: reason.trim() } as any);
      if (result.error) throw result.error;
      await onSaved(); toast.success("Rättelsen är sparad med logg.");
    } catch(e) { toast.error(e && typeof e === "object" && "message" in e ? String(e.message) : "Kunde inte spara rättelsen."); }
    finally {setSaving(false);}
  }
  return <Dialog open onOpenChange={o => !o && !saving && onClose()}><DialogContent><DialogHeader><DialogTitle>{correction.adding ? "Komplettera stämpling" : "Justera stämpling"}</DialogTitle><DialogDescription>{correction.row.employees?.name} · Ursprungliga uppgifter och alla rättelser bevaras i loggen.</DialogDescription></DialogHeader><Label htmlFor="correction-time">Tidpunkt (svensk tid)</Label><Input id="correction-time" type="datetime-local" value={value} onChange={e => setValue(e.target.value)}/><Label htmlFor="correction-offset">Vid tidsomställning</Label><Select value={offset} onValueChange={v => setOffset(v as typeof offset)}><SelectTrigger id="correction-offset"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="auto">Automatiskt</SelectItem><SelectItem value="summer">Sommartid (UTC+2)</SelectItem><SelectItem value="winter">Vintertid (UTC+1)</SelectItem></SelectContent></Select><div className="flex gap-2"><Button variant={type === "in" ? "default" : "outline"} onClick={() => setType("in")}>IN</Button><Button variant={type === "out" ? "default" : "outline"} onClick={() => setType("out")}>UT</Button></div><Label htmlFor="correction-reason">Anledning</Label><Textarea id="correction-reason" value={reason} onChange={e => setReason(e.target.value)} maxLength={2000}/><DialogFooter><Button disabled={saving} variant="outline" onClick={onClose}>Avbryt</Button><Button disabled={saving || !reason.trim() || !value} onClick={save}>{saving ? "Sparar…" : "Spara rättelse"}</Button></DialogFooter></DialogContent></Dialog>;
}