import { createFileRoute, useParams } from "@tanstack/react-router";
import { getSiteBrand } from "@/lib/site-brand";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { computeHours, type CheckInEvent, type EmployeeInfo } from "@/lib/hours";

export const Route = createFileRoute("/projects/$id/schema")({
  head: () => ({ meta: [{ title: "Schema – restaurangboken.se" }, { name: "robots", content: "noindex" }] }),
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

function shiftHours(s: Shift): number {
  const [sh, sm] = s.start_time.split(":").map(Number);
  const [eh, em] = s.end_time.split(":").map(Number);
  return Math.max(0, (eh * 60 + em - (sh * 60 + sm)) / 60);
}

function SchedulePage() {
  const { id } = useParams({ from: "/projects/$id/schema" });
  const isLoggen = getSiteBrand() === "personalloggen";
  const qc = useQueryClient();
  const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<Shift | null>(null);
  const [form, setForm] = useState({ employee_id: "", shift_date: "", start_time: "08:00", end_time: "16:00", note: "" });
  const [saving, setSaving] = useState(false);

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
  const { data: workedRows } = useQuery({ queryKey: ["schema-worked", id, from, to], queryFn: () => fetchWorked(id, from, to) });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["shifts", id] });
    qc.invalidateQueries({ queryKey: ["schema-worked", id] });
  };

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
    const events: CheckInEvent[] = (workedRows ?? []).map((r) => ({ employee_id: r.employee_id, type: r.type, ts: r.ts }));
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
    } as any);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Passet är tillagt");
    setAddOpen(false);
    setForm((f) => ({ ...f, note: "" }));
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Schema</h2>
          <p className="text-sm text-muted-foreground">Planera veckans pass. Personalen checkar in med QR-kod när passet börjar.</p>
        </div>
        <Button onClick={() => { setForm((f) => ({ ...f, shift_date: todayStr })); setAddOpen(true); }}>
          <Plus className="h-4 w-4 mr-1.5" /> Lägg till pass
        </Button>
      </div>

      <div className="flex items-center gap-3">
        <Button variant="outline" size="sm" onClick={() => moveWeek(-1)} aria-label="Föregående vecka"><ChevronLeft className="h-4 w-4" /></Button>
        <span className="text-sm font-medium">
          Vecka {days[0].toLocaleDateString("sv-SE", { day: "numeric", month: "short" })} – {days[6].toLocaleDateString("sv-SE", { day: "numeric", month: "short" })}
        </span>
        <Button variant="outline" size="sm" onClick={() => moveWeek(1)} aria-label="Nästa vecka"><ChevronRight className="h-4 w-4" /></Button>
        <Button variant="ghost" size="sm" onClick={() => setWeekStart(mondayOf(new Date()))}>Den här veckan</Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Laddar schema…</p>
      ) : emps.length === 0 ? (
        <p className="text-sm text-muted-foreground">Lägg till personer under Personer &amp; företag först – sedan kan du schemalägga dem här.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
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
                          {cell.map((s) => (
                            <button
                              key={s.id}
                              onClick={() => setSelected(s)}
                              className="block w-full rounded-md bg-primary/10 px-2 py-1 text-left text-xs font-medium text-foreground hover:bg-primary/20"
                              title={s.note ?? undefined}
                            >
                              {fmtTime(s.start_time)}–{fmtTime(s.end_time)}
                            </button>
                          ))}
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
      )}

      {(shifts ?? []).length > 0 && (
        <div className="rounded-xl border border-border bg-card p-4">
          <h3 className="text-sm font-semibold">Schemalagt vs arbetat den här veckan</h3>
          <table className="mt-2 w-full text-sm max-w-xl">
            <thead className="text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-1.5 pr-3 font-semibold">Person</th>
                <th className="py-1.5 pr-3 font-semibold text-right">Schemalagt</th>
                <th className="py-1.5 font-semibold text-right">Arbetat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {emps.filter((e) => (summary.scheduled.get(e.id) ?? 0) > 0 || (summary.worked.get(e.id) ?? 0) > 0).map((e) => (
                <tr key={e.id}>
                  <td className="py-1.5 pr-3">{e.name}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">{fmtH(summary.scheduled.get(e.id) ?? 0)} h</td>
                  <td className="py-1.5 text-right tabular-nums">{fmtH(summary.worked.get(e.id) ?? 0)} h</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-muted-foreground">Arbetad tid räknas från in- och utcheckningar; pass utan utcheckning räknas inte.</p>
        </div>
      )}

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm">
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
              <Label htmlFor="shift-note">Anteckning (valfritt)</Label>
              <Input id="shift-note" value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} placeholder="T.ex. kassa, bar" />
            </div>
            <Button type="submit" className="w-full" disabled={saving}>{saving ? "Sparar…" : "Spara pass"}</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!selected} onOpenChange={(o) => { if (!o) setSelected(null); }}>
        <DialogContent className="max-w-xs">
          <DialogHeader><DialogTitle className="text-base">Pass</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-3 text-sm">
              <p className="font-medium">{fmtTime(selected.start_time)}–{fmtTime(selected.end_time)} · {selected.shift_date}</p>
              <p className="text-muted-foreground">{(employees ?? []).find((e) => e.id === selected.employee_id)?.name ?? ""}</p>
              {selected.note && <p className="text-muted-foreground">{selected.note}</p>}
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
