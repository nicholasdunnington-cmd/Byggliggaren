import { createFileRoute, useParams } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { publishRestaurantShift } from "@/lib/restaurant-schedule.functions";
import { restaurantPageHead } from "@/lib/restaurant-settings";
import { fetchProject } from "@/lib/queries";
import { selfcheckEnabled } from "@/lib/selfcheck";
import { Checkbox } from "@/components/ui/checkbox";
import { getSiteBrand } from "@/lib/site-brand";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormDialogContent } from "@/components/FormDialogContent";
import { ChevronLeft, ChevronRight, Plus, Trash2, Copy, Send, Megaphone, Undo2 } from "lucide-react";
import { DEPARTMENTS, SHIFT_PRESETS, canOpenForCover, departmentKey, initialDayIndex, shiftHours } from "@/lib/restaurant-shifts";
import { toast } from "sonner";
import { computeHours, type CheckInEvent, type EmployeeInfo } from "@/lib/hours";
import { getAttendanceReport } from "@/lib/attendance.functions";
import { Link } from "@tanstack/react-router";
import { useAppMode } from "@/lib/app-mode";

export const Route = createFileRoute("/projects/$id/schema")({
  head: () => restaurantPageHead("Schema och tidrapportering", "Planera arbetspass, publicera schema och godkänn personalens arbetade timmar."),
  component: SchedulePage,
});

type Shift = {
  id: string;
  project_id: string;
  employee_id: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  note: string | null;
  department: string;
  published: boolean;
  selfcheck?: boolean;
};

type Emp = { id: string; name: string; company_name: string };

const ymd = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });

function mondayOf(date: Date): Date {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7; // måndag = 0
  d.setDate(d.getDate() - day);
  d.setHours(12, 0, 0, 0);
  return d;
}

const DAY_NAMES = ["Mån", "Tis", "Ons", "Tor", "Fre", "Lör", "Sön"];

async function fetchEmployees(projectId: string): Promise<Emp[]> {
  const { data, error } = await supabase
    .from("employees")
    .select("id, name, companies!inner(name, project_id)")
    .eq("companies.project_id", projectId)
    .order("name");
  if (error) throw error;
  return (data ?? []).map((r: any) => ({ id: r.id, name: r.name, company_name: r.companies?.name ?? "—" }));
}

async function fetchShifts(projectId: string, from: string, to: string): Promise<Shift[]> {
  const { data, error } = await supabase
    .from("shifts")
    .select("*")
    .eq("project_id", projectId)
    .gte("shift_date", from)
    .lte("shift_date", to)
    .order("start_time");
  if (error) throw error;
  return (data ?? []) as Shift[];
}

async function fetchWorked(projectId: string, from: string, to: string) {
  const start = new Date(`${from}T00:00:00`);
  start.setDate(start.getDate() - 1);
  const end = new Date(`${to}T23:59:59`);
  end.setDate(end.getDate() + 1);
  const all: any[] = [];
  for (let page = 0; page < 50; page++) {
    const { data, error } = await supabase
      .from("check_ins")
      .select("employee_id, type, ts, employees(id, name, personal_number, companies(name, org_nr))")
      .eq("project_id", projectId)
      .gte("ts", start.toISOString())
      .lte("ts", end.toISOString())
      .order("ts", { ascending: true })
      .range(page * 1000, page * 1000 + 999);
    if (error) throw error;
    all.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  return all;
}

const fmtTime = (t: string) => t.slice(0, 5);
const fmtH = (n: number) => n.toLocaleString("sv-SE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

type Swap = { id: string; shift_id: string; status: string; open_by_manager: boolean; from_employee_id: string; to_employee_id: string | null; note: string | null; shifts: { shift_date: string; start_time: string; end_time: string } | null };

const DAY_LONG = ["Måndag", "Tisdag", "Onsdag", "Torsdag", "Fredag", "Lördag", "Söndag"];

function SchedulePage() {
  const { id } = useParams({ from: "/projects/$id/schema" });
  const isLoggen = getSiteBrand() === "personalloggen";
  const nativeApp = useAppMode().native && isLoggen;
  const qc = useQueryClient();
  const publishShift = useServerFn(publishRestaurantShift);
  const getReport = useServerFn(getAttendanceReport);
  const [emailOnPublish, setEmailOnPublish] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const { data: project } = useQuery({ queryKey: ["project", id], queryFn: () => fetchProject(id) });
  const selfcheckOn = selfcheckEnabled(project as { site_brand?: string; selfcheck_enabled?: boolean } | undefined);
  const scheduling = project?.scheduling_enabled !== false;
  const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<Shift | null>(null);
  const [form, setForm] = useState({ employee_id: "", shift_date: "", start_time: "08:00", end_time: "16:00", note: "", department: "Matsal", selfcheck: false });
  const [saving, setSaving] = useState(false);
  const [dayIndex, setDayIndex] = useState<number | null>(null);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  }), [weekStart]);
  const from = ymd(days[0]);
  const to = ymd(days[6]);
  const todayStr = ymd(new Date());

  const { data: employees } = useQuery({ queryKey: ["schema-employees", id], queryFn: () => fetchEmployees(id) });
  const { data: shifts, isLoading } = useQuery({ queryKey: ["shifts", id, from, to], queryFn: () => fetchShifts(id, from, to) });
  const { data: attendance, error: attendanceError, isPending: attendancePending } = useQuery({ queryKey: ["attendance-report", id], queryFn: () => getReport({ data: { projectId: id } }), refetchInterval: 60000 });
  const workedRows = attendance?.safeEvents;
  const unresolved = (attendance?.issues ?? []).filter(i => i.blocking && !i.reviewed && i.date >= from && i.date <= to);
  const approvalBlocked = !!attendanceError || attendancePending || unresolved.length > 0;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["shifts", id] });
    qc.invalidateQueries({ queryKey: ["schema-worked", id] });
    qc.invalidateQueries({ queryKey: ["swaps", id] });
    qc.invalidateQueries({ queryKey: ["approvals", id] });
  };

  const { data: swaps } = useQuery({
    queryKey: ["swaps", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("shift_swaps").select("*, shifts(shift_date, start_time, end_time)").eq("project_id", id).in("status", ["offered", "accepted"]).order("created_at");
      if (error) throw error;
      return (data ?? []) as Swap[];
    },
  });
  const pendingSwaps = (swaps ?? []).filter((sw) => sw.status === "accepted");
  // Pass som chefen har lagt ut och som ingen har tagit än.
  const openSwaps = (swaps ?? []).filter((sw) => sw.status === "offered" && sw.open_by_manager && (sw.shifts?.shift_date ?? "") >= todayStr);
  const swapByShift = new Map((swaps ?? []).map((sw) => [sw.shift_id, sw]));
  const activeDay = dayIndex ?? initialDayIndex(days.map(ymd), todayStr);
  const { data: approvals } = useQuery({
    queryKey: ["approvals", id, from],
    queryFn: async () => {
      const { data, error } = await supabase.from("timesheet_approvals").select("*").eq("project_id", id).eq("week_start", from);
      if (error) throw error;
      return data ?? [];
    },
  });
  const empName = (eid: string | null) => (employees ?? []).find((e) => e.id === eid)?.name ?? "—";
  const drafts = (shifts ?? []).filter((s) => !s.published);

  async function publishWeek() {
    if (publishing || !scheduling) return;
    setPublishing(true);
    let failedEmails = 0;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      for (const shift of drafts) {
        const result = await publishShift({ data: { shiftId: shift.id } });
        if (result.published && emailOnPublish && session?.access_token) {
          // Each newly published shift is one event for one recipient.
          const response = await fetch("/lovable/email/transactional/send", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
            body: JSON.stringify({ templateName: "restaurant-shift-published", templateData: { shiftId: shift.id } }),
          });
          const sent = await response.json();
          if (!response.ok || !sent.success) failedEmails++;
        }
      }
      toast.success("Veckans schema är publicerat – personalen ser det under Mina pass");
      if (failedEmails) toast.warning(`${failedEmails} pass kunde inte mejlas. Kontrollera personalens e-postadresser.`);
      else if (emailOnPublish) toast.success("Schemamejlen är köade för sändning");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Kunde inte publicera alla pass");
    } finally {
      setPublishing(false);
      refresh();
    }
  }

  async function copyLastWeek() {
    const pf = new Date(days[0]); pf.setDate(pf.getDate() - 7);
    const pt = new Date(days[6]); pt.setDate(pt.getDate() - 7);
    const prev = await fetchShifts(id, ymd(pf), ymd(pt));
    if (prev.length === 0) return toast.error("Förra veckan har inga pass");
    const rows = prev.map((s) => {
      const d = new Date(`${s.shift_date}T12:00:00`); d.setDate(d.getDate() + 7);
      return { project_id: id, employee_id: s.employee_id, shift_date: ymd(d), start_time: s.start_time, end_time: s.end_time, note: s.note, department: s.department, selfcheck: s.selfcheck === true, published: false };
    });
    const { error } = await supabase.from("shifts").insert(rows as any);
    if (error) return toast.error(error.message);
    toast.success(`${rows.length} pass kopierade som utkast`);
    refresh();
  }

  async function decideSwap(swapId: string, approve: boolean) {
    const { error } = await supabase.rpc("decide_shift_swap", { _swap_id: swapId, _approve: approve });
    if (error) return toast.error(error.message);
    toast.success(approve ? "Bytet är godkänt och schemat uppdaterat" : "Bytet är avböjt");
    refresh();
  }

  async function openForCover(shift: Shift) {
    const { error } = await supabase.rpc("open_shift_for_cover", { _shift_id: shift.id, _note: "" });
    if (error) return toast.error(error.message);
    toast.success("Passet är utlagt som ledigt – personalen ser det under Mina pass");
    setSelected(null);
    refresh();
  }

  async function closeOpenShift(swapId: string) {
    const { error } = await supabase.rpc("close_open_shift", { _swap_id: swapId });
    if (error) return toast.error(error.message);
    toast.success("Passet är inte längre utlagt");
    setSelected(null);
    refresh();
  }

  async function approveHours(rows: { employee_id: string; scheduled: number; worked: number; approved: number }[]) {
    if (approvalBlocked) { toast.error("Granska avvikande pass innan timmarna godkänns."); return; }
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("timesheet_approvals").upsert(rows.map((r) => ({
      project_id: id, employee_id: r.employee_id, week_start: from,
      scheduled_hours: r.scheduled, worked_hours: r.worked, approved_hours: r.approved,
      approved_by: u.user?.id ?? null, approved_at: new Date().toISOString(),
    })), { onConflict: "project_id,employee_id,week_start" });
    if (error) return toast.error(error.message);
    toast.success("Timmarna är godkända");
    refresh();
  }

  const byEmpDay = useMemo(() => {
    const m = new Map<string, Shift[]>();
    for (const s of shifts ?? []) {
      const k = `${s.employee_id}:${s.shift_date}`;
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return m;
  }, [shifts]);

  const emps = useMemo(() => {
    const list = employees ?? [];
    const withShifts = new Set((shifts ?? []).map((s) => s.employee_id));
    const extra = list.filter((e) => withShifts.has(e.id));
    const rest = list.filter((e) => !withShifts.has(e.id));
    return [...extra, ...rest];
  }, [employees, shifts]);

  const summary = useMemo(() => {
    const events: CheckInEvent[] = (workedRows ?? []).map((r) => ({ employee_id: r.employee_id, type: r.type as "in" | "out", ts: r.ts }));
    const infos: EmployeeInfo[] = [];
    const seen = new Set<string>();
    for (const r of workedRows ?? []) {
      if (!r.employees || seen.has(r.employee_id)) continue;
      seen.add(r.employee_id);
      infos.push({ id: r.employee_id, name: r.employees.name, personal_number: r.employees.personal_number, company_name: r.employees.companies?.name ?? "—", company_org_nr: null });
    }
    const worked = new Map<string, number>();
    for (const e of computeHours(events, infos)) {
      const daysInRange = e.days.filter((d) => d.date >= from && d.date <= to);
      worked.set(e.employee_id, daysInRange.reduce((s, d) => s + d.hours, 0));
    }
    const scheduled = new Map<string, number>();
    for (const s of shifts ?? []) scheduled.set(s.employee_id, (scheduled.get(s.employee_id) ?? 0) + shiftHours(s));
    return { worked, scheduled };
  }, [workedRows, shifts, from, to]);

  async function addShift(e: React.FormEvent) {
    e.preventDefault();
    if (!form.employee_id || !form.shift_date) return toast.error("Välj person och datum");
    if (form.end_time <= form.start_time) return toast.error("Sluttiden måste vara efter starttiden");
    setSaving(true);
    const { error } = await supabase.from("shifts").insert({
      project_id: id,
      employee_id: form.employee_id,
      shift_date: form.shift_date,
      start_time: form.start_time,
      end_time: form.end_time,
      note: form.note.trim() || null,
      department: form.department,
      selfcheck: form.selfcheck,
      published: false,
    } as any);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Passet är tillagt");
    setAddOpen(false);
    setForm((f) => ({ ...f, note: "", selfcheck: false }));
    refresh();
  }

  async function toggleSelfcheck(shift: Shift, next: boolean) {
    const { error } = await supabase.from("shifts").update({ selfcheck: next } as never).eq("id", shift.id);
    if (error) return toast.error("Kunde inte spara ansvaret");
    setSelected({ ...shift, selfcheck: next });
    toast.success(next ? "Ansvar för egenkontrollen är lagt på passet" : "Ansvaret är borttaget från passet");
    refresh();
  }

  async function deleteShift(shift: Shift) {
    const { error } = await supabase.from("shifts").delete().eq("id", shift.id);
    if (error) return toast.error(error.message);
    toast.success("Passet är borttaget");
    setSelected(null);
    refresh();
  }

  const moveWeek = (delta: number) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + delta * 7);
    setWeekStart(d);
  };

  if (!isLoggen) {
    return (
      <div className="space-y-3">
        <h2 className="text-xl font-semibold">Schema</h2>
        <p className="text-sm text-muted-foreground">
          Schemaläggning ingår i <a href="https://restaurangboken.se" className="underline text-primary">restaurangboken.se</a>.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className={`restaurant-page-heading flex flex-wrap items-center justify-between gap-3${nativeApp ? " restaurant-schedule-heading" : ""}`}>
        <div>
          <h2 className="text-xl font-semibold">{scheduling ? "Schema" : "Tidrapportering"}</h2>
          <p className="restaurant-heading-description text-sm text-muted-foreground">{scheduling ? "Planera veckans pass." : "Arbetade och godkända timmar."}</p>
        </div>
        {scheduling && <div className="flex flex-wrap gap-2">
          <Button variant="outline" aria-label="Kopiera förra veckan" onClick={copyLastWeek}><Copy className="h-4 w-4 mr-1.5" /> {nativeApp ? "Kopiera" : "Kopiera förra veckan"}</Button>
          <Button aria-label="Lägg till pass" onClick={() => { setForm((f) => ({ ...f, shift_date: todayStr })); setAddOpen(true); }}>
            <Plus className="h-4 w-4 mr-1.5" /> {nativeApp ? "Pass" : "Lägg till pass"}
          </Button>
        </div>}
      </div>

      <div className={`flex flex-wrap items-center gap-3${nativeApp ? " restaurant-week-picker" : ""}`}>
        <Button variant="outline" size="sm" onClick={() => moveWeek(-1)} aria-label="Föregående vecka"><ChevronLeft className="h-4 w-4" /></Button>
        <span className="text-sm font-medium">
          {!nativeApp && "Vecka "}{days[0].toLocaleDateString("sv-SE", { day: "numeric", ...(nativeApp && days[0].getMonth() === days[6].getMonth() ? {} : { month: "short" as const }) })}{nativeApp ? "–" : " – "}{days[6].toLocaleDateString("sv-SE", { day: "numeric", month: "short" })}
        </span>
        <Button variant="outline" size="sm" onClick={() => moveWeek(1)} aria-label="Nästa vecka"><ChevronRight className="h-4 w-4" /></Button>
        {(!nativeApp || ymd(weekStart) !== ymd(mondayOf(new Date()))) && <Button variant="ghost" size="sm" onClick={() => setWeekStart(mondayOf(new Date()))}>Den här veckan</Button>}
      </div>

      {scheduling && drafts.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/40 bg-primary/5 p-3">
          <p className="text-sm">{drafts.length} pass är utkast och syns inte för personalen än.</p>
          <label className="flex items-center gap-2 text-sm"><Checkbox checked={emailOnPublish} onCheckedChange={(v) => setEmailOnPublish(v === true)} />Mejla personalen vid publicering</label>
          <Button size="sm" disabled={publishing} onClick={publishWeek}><Send className="h-4 w-4 mr-1.5" /> {publishing ? "Publicerar…" : "Publicera veckan"}</Button>
        </div>
      )}

      {scheduling && openSwaps.length > 0 && (
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold">Lediga pass</h3>
          <p className="text-xs text-muted-foreground">Personalen ser passen under Mina pass. Den som tar passet får det direkt.</p>
          {openSwaps.map((sw) => (
            <div key={sw.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-sm">
              <span className="min-w-0">{sw.shifts?.shift_date} {sw.shifts ? `${fmtTime(sw.shifts.start_time)}–${fmtTime(sw.shifts.end_time)}` : ""} · {empName(sw.from_employee_id)}</span>
              <Button size="sm" variant="outline" onClick={() => closeOpenShift(sw.id)}>Ta tillbaka</Button>
            </div>
          ))}
        </div>
      )}

      {scheduling && pendingSwaps.length > 0 && (
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold">Passbyten att godkänna</h3>
          {pendingSwaps.map((sw) => (
            <div key={sw.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span>{empName(sw.from_employee_id)} → {empName(sw.to_employee_id)} · {sw.shifts?.shift_date} {sw.shifts ? `${fmtTime(sw.shifts.start_time)}–${fmtTime(sw.shifts.end_time)}` : ""}{sw.note ? ` · ”${sw.note}”` : ""}</span>
              <span className="flex gap-2">
                <Button size="sm" onClick={() => decideSwap(sw.id, true)}>Godkänn</Button>
                <Button size="sm" variant="outline" onClick={() => decideSwap(sw.id, false)}>Avböj</Button>
              </span>
            </div>
          ))}
        </div>
      )}

      {scheduling && (isLoading ? (
        <p className="text-sm text-muted-foreground">Laddar schema…</p>
      ) : emps.length === 0 ? (
        <p className="text-sm text-muted-foreground">Lägg till personer under Personal först – sedan kan du schemalägga dem här.</p>
      ) : (
        <>
        <div className="space-y-3 md:hidden">
          <div className="grid grid-cols-7 gap-1" role="tablist" aria-label="Veckans dagar">
            {days.map((d, i) => {
              const count = (shifts ?? []).filter((s) => s.shift_date === ymd(d)).length;
              const active = i === activeDay;
              return (
                <button key={ymd(d)} type="button" role="tab" aria-selected={active} aria-label={`${DAY_LONG[i]} ${d.getDate()}/${d.getMonth() + 1}, ${count} pass`} onClick={() => setDayIndex(i)}
                  className={`flex min-h-14 flex-col items-center justify-center rounded-lg border text-xs ${active ? "border-primary bg-primary text-primary-foreground" : ymd(d) === todayStr ? "border-primary/60 bg-card" : "border-border bg-card"}`}>
                  <span className="font-semibold">{DAY_NAMES[i]}</span>
                  <span className="tabular-nums">{d.getDate()}</span>
                  <span className={`mt-0.5 text-[10px] tabular-nums ${active ? "" : "text-muted-foreground"}`}>{count > 0 ? `${count} pass` : "–"}</span>
                </button>
              );
            })}
          </div>
          {(() => {
            const day = days[activeDay] ?? days[0];
            const dayShifts = (shifts ?? []).filter((s) => s.shift_date === ymd(day));
            return (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">{DAY_LONG[activeDay]} {day.getDate()}/{day.getMonth() + 1}</h3>
                {dayShifts.length === 0 && <p className="text-sm text-muted-foreground">Inga pass den här dagen.</p>}
                {dayShifts.map((s) => {
                  const sw = swapByShift.get(s.id);
                  const isOpen = sw?.status === "offered" && sw.open_by_manager;
                  return (
                    <button key={s.id} type="button" onClick={() => setSelected(s)} data-dept={departmentKey(s.department)} data-draft={!s.published} data-open={isOpen}
                      className="shift-card grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-3 py-3 text-left">
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{empName(s.employee_id)}</span>
                        <span className="block truncate text-xs text-muted-foreground">{s.department}{s.selfcheck ? " · egenkontroll" : ""}{s.note ? ` · ${s.note}` : ""}</span>
                        {(isOpen || !s.published || sw?.status === "accepted") && (
                          <span className="mt-1 block text-xs font-semibold">{isOpen ? "Ledigt pass – söker ersättare" : sw?.status === "accepted" ? "Passbyte väntar på godkännande" : "Utkast"}</span>
                        )}
                      </span>
                      <span className="shrink-0 text-right text-sm font-semibold tabular-nums">{fmtTime(s.start_time)}–{fmtTime(s.end_time)}</span>
                    </button>
                  );
                })}
                <Button variant="outline" className="w-full" onClick={() => { setForm((f) => ({ ...f, shift_date: ymd(day) })); setAddOpen(true); }}>
                  <Plus className="h-4 w-4 mr-1.5" /> Lägg till pass {DAY_LONG[activeDay].toLowerCase()}
                </Button>
              </div>
            );
          })()}
        </div>
        <div className="hidden overflow-x-auto rounded-xl border border-border bg-card md:block">
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr className="border-b border-border bg-secondary/60 text-left">
                <th className="px-3 py-2.5 font-semibold w-44">Person</th>
                {days.map((d, i) => (
                  <th key={i} className={`px-2 py-2.5 font-semibold ${ymd(d) === todayStr ? "text-primary" : ""}`}>
                    {DAY_NAMES[i]} {d.getDate()}/{d.getMonth() + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {emps.map((emp) => (
                <tr key={emp.id}>
                  <td className="px-3 py-2 align-top">
                    <div className="font-medium leading-tight">{emp.name}</div>
                    <div className="text-xs text-muted-foreground">{emp.company_name}</div>
                  </td>
                  {days.map((d) => {
                    const cell = byEmpDay.get(`${emp.id}:${ymd(d)}`) ?? [];
                    return (
                      <td key={ymd(d)} className={`px-2 py-2 align-top ${ymd(d) === todayStr ? "bg-primary/5" : ""}`}>
                        <div className="space-y-1">
                          {cell.map((s) => {
                            const sw = swapByShift.get(s.id);
                            const isOpen = sw?.status === "offered" && sw.open_by_manager;
                            return (
                            <button
                              key={s.id}
                              onClick={() => setSelected(s)}
                              data-dept={departmentKey(s.department)} data-draft={!s.published} data-open={isOpen}
                              className="shift-card block w-full rounded-md px-2 py-1 text-left text-xs font-medium text-foreground hover:opacity-80"
                              title={s.note ?? undefined}
                            >
                              {fmtTime(s.start_time)}–{fmtTime(s.end_time)}
                              <span className="block text-[10px] font-normal text-muted-foreground">{s.department}{s.selfcheck ? " · egenkontroll" : ""}{s.published ? "" : " · utkast"}{isOpen ? " · ledigt" : ""}</span>
                            </button>
                            );
                          })}
                          <button
                            onClick={() => { setForm((f) => ({ ...f, employee_id: emp.id, shift_date: ymd(d) })); setAddOpen(true); }}
                            className="block w-full rounded-md border border-dashed border-border px-2 py-1 text-xs text-muted-foreground hover:text-foreground hover:border-foreground/30"
                            aria-label={`Lägg till pass för ${emp.name} ${DAY_NAMES[days.indexOf(d)]}`}
                          >
                            +
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {DEPARTMENTS.map((d) => <span key={d} className="inline-flex items-center gap-1.5"><span className="shift-dot" data-dept={departmentKey(d)} aria-hidden="true" />{d}</span>)}
          <span>Streckad ram = utkast</span>
        </p>
        </>
      ))}

      {emps.length > 0 && (
        <div className="overflow-x-auto border-t border-border py-4">
          <h3 className="text-sm font-semibold">{scheduling ? "Schemalagt vs arbetat den här veckan" : "Arbetade timmar den här veckan"}</h3>
          {approvalBlocked && <p className="text-sm text-destructive">Timmarna kan inte godkännas innan avvikande pass har granskats. <Link to="/projects/$id/timmar" params={{ id }} className="underline">Visa avvikande pass</Link></p>}
          <table className="mt-2 w-full min-w-[480px] text-sm max-w-xl">
            <thead className="text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-1.5 pr-3 font-semibold">Person</th>
                {scheduling && <th className="py-1.5 pr-3 font-semibold text-right">Schemalagt</th>}
                <th className="py-1.5 pr-3 font-semibold text-right">Arbetat</th>
                <th className="py-1.5 font-semibold text-right">Godkänt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {emps.filter((e) => (summary.scheduled.get(e.id) ?? 0) > 0 || (summary.worked.get(e.id) ?? 0) > 0).map((e) => (
                <tr key={e.id}>
                  <td className="py-1.5 pr-3">{e.name}</td>
                  {scheduling && <td className="py-1.5 pr-3 text-right tabular-nums">{fmtH(summary.scheduled.get(e.id) ?? 0)} h</td>}
                  {(() => {
                    const sch = scheduling ? summary.scheduled.get(e.id) ?? 0 : 0;
                    const wk = summary.worked.get(e.id) ?? 0;
                    const dev = Math.abs(wk - sch) >= 0.25;
                    const ap = (approvals ?? []).find((a: any) => a.employee_id === e.id);
                    return (
                      <>
                        <td className={`py-1.5 pr-3 text-right tabular-nums ${dev ? "text-amber-600 font-medium" : ""}`}>{fmtH(wk)} h</td>
                        <td className="py-1.5 text-right">
                          {ap ? <span className="tabular-nums text-primary">{fmtH(Number(ap.approved_hours))} h ✓</span> : (
                            <span className="inline-flex gap-1">
                              <Button disabled={approvalBlocked} size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => approveHours([{ employee_id: e.id, scheduled: sch, worked: wk, approved: wk }])}>Arbetat</Button>
                              {scheduling && dev && <Button disabled={approvalBlocked} size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => approveHours([{ employee_id: e.id, scheduled: sch, worked: wk, approved: sch }])}>Schema</Button>}
                            </span>
                          )}
                        </td>
                      </>
                    );
                  })()}
                </tr>
              ))}
            </tbody>
          </table>
          <Button disabled={approvalBlocked} size="sm" className="mt-3" onClick={() => approveHours(emps.filter((e) => ((summary.scheduled.get(e.id) ?? 0) > 0 || (summary.worked.get(e.id) ?? 0) > 0) && !(approvals ?? []).some((a: any) => a.employee_id === e.id)).map((e) => ({ employee_id: e.id, scheduled: summary.scheduled.get(e.id) ?? 0, worked: summary.worked.get(e.id) ?? 0, approved: summary.worked.get(e.id) ?? 0 })))}>Godkänn veckans timmar</Button>
          <p className="mt-2 text-xs text-muted-foreground">Gul siffra = avvikelse mot schemat. ”Arbetat” godkänner stämplad tid, ”Schema” godkänner schemalagd tid. Arbetad tid räknas från in- och utcheckningar; pass utan utcheckning räknas inte.</p>
        </div>
      )}

      {isLoggen && !nativeApp && project?.payroll_enabled !== false && <Link to="/projects/$id/loneunderlag" params={{ id }} className="block border-t border-border py-4 text-sm font-medium text-primary underline-offset-4 hover:underline">Löneunderlag med OB finns under Tid & liggare →</Link>}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <FormDialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="text-base">Lägg till pass</DialogTitle></DialogHeader>
          <form onSubmit={addShift} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="shift-emp">Person</Label>
              <select
                id="shift-emp"
                value={form.employee_id}
                onChange={(e) => setForm((f) => ({ ...f, employee_id: e.target.value }))}
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                required
              >
                <option value="">Välj person…</option>
                {(employees ?? []).map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="shift-date">Datum</Label>
              <Input id="shift-date" type="date" value={form.shift_date} onChange={(e) => setForm((f) => ({ ...f, shift_date: e.target.value }))} required />
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Snabbval av tider">
              {SHIFT_PRESETS.map((p) => {
                const on = form.start_time === p.start && form.end_time === p.end;
                return (
                  <button key={p.label} type="button" aria-pressed={on} onClick={() => setForm((f) => ({ ...f, start_time: p.start, end_time: p.end }))}
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}>
                    {p.label} <span className="font-normal tabular-nums">{p.start}–{p.end}</span>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label htmlFor="shift-start">Start</Label>
                <Input id="shift-start" type="time" value={form.start_time} onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="shift-end">Slut</Label>
                <Input id="shift-end" type="time" value={form.end_time} onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))} required />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="shift-dept">Avdelning</Label>
              <select id="shift-dept" value={form.department} onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="shift-note">Anteckning (valfritt)</Label>
              <Input id="shift-note" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} placeholder="T.ex. kassa, bar" />
            </div>
            {selfcheckOn && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.selfcheck} onChange={(e) => setForm((f) => ({ ...f, selfcheck: e.target.checked }))} className="h-4 w-4 rounded border-input accent-primary" />
                Ansvarar för egenkontrollen på passet
              </label>
            )}
            <DialogFooter><Button type="submit" className="w-full" disabled={saving}>{saving ? "Sparar…" : "Spara pass"}</Button></DialogFooter>
          </form>
        </FormDialogContent>
      </Dialog>

      <Dialog open={!!selected} onOpenChange={(o) => { if (!o) setSelected(null); }}>
        <DialogContent className="max-w-xs">
          <DialogHeader><DialogTitle className="text-base">Pass</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-3 text-sm">
              <p className="font-medium">{fmtTime(selected.start_time)}–{fmtTime(selected.end_time)} · {selected.shift_date}</p>
              <p className="text-muted-foreground">{(employees ?? []).find((e) => e.id === selected.employee_id)?.name ?? ""} · {selected.department}</p>
              {selected.note && <p className="text-muted-foreground">{selected.note}</p>}
              {selfcheckOn && (
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={selected.selfcheck === true} onChange={(e) => toggleSelfcheck(selected, e.target.checked)} className="h-4 w-4 rounded border-input accent-primary" />
                  Ansvarar för egenkontrollen
                </label>
              )}
              {(() => {
                const sw = swapByShift.get(selected.id);
                if (sw?.status === "offered" && sw.open_by_manager) return (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">Passet är utlagt som ledigt. Den första som tar det får passet.</p>
                    <Button variant="outline" className="w-full" onClick={() => closeOpenShift(sw.id)}><Undo2 className="h-4 w-4 mr-1.5" /> Ta tillbaka utlysningen</Button>
                  </div>
                );
                if (!canOpenForCover(selected, todayStr, !!sw)) return selected.published ? null : <p className="text-xs text-muted-foreground">Publicera veckan först om passet ska läggas ut som ledigt.</p>;
                return (
                  <div className="space-y-2">
                    <Button variant="outline" className="w-full" onClick={() => openForCover(selected)}><Megaphone className="h-4 w-4 mr-1.5" /> Lägg ut som ledigt pass</Button>
                    <p className="text-xs text-muted-foreground">Vid sjukdom eller förhinder: kollegorna får en notis och den första som tar passet får det.</p>
                  </div>
                );
              })()}
              <Button variant="destructive" className="w-full" onClick={() => deleteShift(selected)}>
                <Trash2 className="h-4 w-4 mr-1.5" /> Ta bort passet
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
