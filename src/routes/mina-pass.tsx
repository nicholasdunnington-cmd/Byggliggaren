import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState, useRef } from "react";
import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FormDialogContent } from "@/components/FormDialogContent";
import { useServerFn } from "@tanstack/react-start";
import { getMyStampSites } from "@/lib/my-stamp.functions";
import { staffViews, staffLabels, staffDetails, type StaffView } from "@/lib/staff-home";
import { detectLang } from "@/lib/checkin-i18n";
import { workerDict } from "@/lib/worker-i18n";
import { DICTS } from "@/lib/checkin-i18n";
import { toast } from "sonner";
import { getSiteBrand } from "@/lib/site-brand";
import { ChevronLeft, ChevronRight, Repeat, CalendarDays, Clock3, LogIn, HandHelping, ArrowUpRight, TabletSmartphone } from "lucide-react";
import { departmentKey, shiftHours } from "@/lib/restaurant-shifts";
import { MyStampCard } from "@/components/personalloggen/MyStampCard";

export const Route = createFileRoute("/mina-pass")({
  // Sessionen finns bara i webbläsaren; kontrollen på servern skickade alltid via inloggningssidan.
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { view?: StaffView } => {
    const view = search["view"];
    return view === "stamp" || view === "schedule" || view === "vacant" || view === "hours" ? { view } : {};
  },
  head: () => ({ meta: [
    { title: "Mina pass och timmar – Restaurangboken" },
    { name: "description", content: "Personalens översikt i Restaurangboken: stämpla, se ditt schema, ta lediga pass och följ dina arbetade timmar." },
    { property: "og:title", content: "Mina pass och timmar – Restaurangboken" },
    { property: "og:description", content: "Ditt schema, lediga pass och arbetade timmar samlade i Restaurangboken." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw redirect({ to: "/login" });
  },
  component: MyShiftsPage,
});

type MyShift = {
  id: string; project_id: string; project_name: string; employee_id: string; employee_name: string;
  shift_date: string; start_time: string; end_time: string; department: string; note: string | null;
  is_mine: boolean; swap_id: string | null; swap_status: string | null; swap_from: string | null;
  swap_target: string | null; swap_to: string | null; swap_open: boolean; swap_note: string | null;
};

const ymd = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
const t5 = (t: string) => t.slice(0, 5);
function mondayOf(date: Date) {
  const d = new Date(date);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  d.setHours(12, 0, 0, 0);
  return d;
}

function MyShiftsPage() {
  const qc = useQueryClient();
  const { view } = Route.useSearch();
  const heading = useRef<HTMLHeadingElement>(null);
  const [lang] = useState(detectLang);
  const [homeTitle, stampTitle, scheduleTitle, vacantTitle, hoursTitle, backTitle, noUpcoming, noVacant] = staffLabels(lang);
  const [completed, noCompleted, reviewPending, loadError, retry, thisMonth] = staffDetails(lang);
  const w = workerDict(lang);
  const loadSites = useServerFn(getMyStampSites);
  const { data: sites, isLoading: loadingSites, isError: sitesError } = useQuery({ queryKey: ["my-stamp-sites"], queryFn: () => loadSites(), refetchInterval: 60000 });
  const availableViews = staffViews(sites ?? []);
  const selected = view && (loadingSites || availableViews.includes(view)) ? view : undefined;
  const [monthOffset, setMonthOffset] = useState(0);
  const monthDate = new Date(); monthDate.setDate(1); monthDate.setMonth(monthDate.getMonth() + monthOffset);
  const monthKey = ymd(monthDate).slice(0, 7);
  const days = (sites ?? []).flatMap(site => site.days.filter(d => d.date.startsWith(monthKey)).map(d => ({ ...d, name: site.projectName, id: site.employeeId })));
  const workedHours = days.reduce((sum, d) => sum + d.hours, 0);
  const currentMonth = ymd(new Date()).slice(0, 7);
  const monthTotal = (sites ?? []).flatMap(site => site.days).filter(d => d.date.startsWith(currentMonth)).reduce((sum, d) => sum + d.hours, 0);
  const formatHours = (n: number) => n.toLocaleString(lang, { maximumFractionDigits: 1 });
  useEffect(() => { window.scrollTo(0, 0); heading.current?.focus({ preventScroll: true }); }, [view]);
  const [week, setWeek] = useState(() => mondayOf(new Date()));
  const [offer, setOffer] = useState<MyShift | null>(null);
  const [target, setTarget] = useState("");
  const [note, setNote] = useState("");
  const end = useMemo(() => { const d = new Date(week); d.setDate(d.getDate() + 13); return d; }, [week]);
  const from = ymd(week), to = ymd(end);

  const { data: shifts, isLoading, isError: shiftsError } = useQuery({
    queryKey: ["my-shifts", from, to],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_my_shifts", { _from: from, _to: to });
      if (error) throw error;
      return (data ?? []) as MyShift[];
    },
  });
  const { data: colleagues } = useQuery({
    queryKey: ["my-colleagues"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_my_colleagues");
      if (error) throw error;
      return data ?? [];
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["my-shifts"] });

  async function run(p: PromiseLike<{ error: { message: string } | null }>, ok: string) {
    const { error } = await p;
    if (error) return toast.error(error.message);
    toast.success(ok);
    refresh();
  }

  if (getSiteBrand() !== "personalloggen") {
    return <AppShell><p className="text-sm text-muted-foreground">Mina pass finns i restaurangboken.se.</p></AppShell>;
  }

  const enabledProjects = new Set((sites ?? []).filter(site => site.scheduling).map(site => site.projectId));
  const visibleShifts = (shifts ?? []).filter(s => enabledProjects.has(s.project_id));
  const mine = visibleShifts.filter((s) => s.is_mine);
  // Lediga pass som chefen lagt ut tas direkt; byten som en kollega erbjuder godkänns av chefen.
  const vacant = visibleShifts.filter((s) => !s.is_mine && s.swap_open);
  const open = visibleShifts.filter((s) => !s.is_mine && !s.swap_open);
  const hours = mine.reduce((sum, s) => sum + shiftHours(s), 0);
  const dayLabel = (s: MyShift) => new Date(`${s.shift_date}T12:00:00`).toLocaleDateString(lang, { weekday: "long", day: "numeric", month: "short" });
  const move = (n: number) => { const d = new Date(week); d.setDate(d.getDate() + n * 7); setWeek(d); };

  const next = [...mine].filter(s => Date.parse(`${s.shift_date}T${t5(s.end_time)}:00`) >= Date.now()).sort((a, b) => `${a.shift_date}${a.start_time}`.localeCompare(`${b.shift_date}${b.start_time}`))[0];
  const current = (sites ?? []).find(site => site.last?.type === "in") ?? sites?.[0];
  const titles = { stamp: stampTitle, schedule: scheduleTitle, vacant: vacantTitle, hours: hoursTitle };
  const icons = { stamp: current?.method === "kiosk" ? TabletSmartphone : LogIn, schedule: CalendarDays, vacant: HandHelping, hours: Clock3 };
  const summaries = {
    stamp: current?.method === "kiosk" ? w.stampOnTablet : (current?.last?.type === "in" ? DICTS[lang].checkOut : DICTS[lang].checkIn).toLocaleLowerCase(lang).replace(/^./u, c => c.toLocaleUpperCase(lang)),
    schedule: next ? `${dayLabel(next)} · ${t5(next.start_time)}–${t5(next.end_time)}` : noUpcoming,
    vacant: vacant.length + open.length > 0 ? String(vacant.length + open.length) : noVacant,
    hours: `${formatHours(monthTotal)} h · ${thisMonth}`,
  };
  return (
    <AppShell staff>
      <div className="mx-auto max-w-xl space-y-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {selected && <Button variant="ghost" className="-ml-3 h-11 gap-1 text-primary" asChild><Link to="/mina-pass" search={{}}><ChevronLeft />{backTitle}</Link></Button>}
        <div>
          <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">{selected ? titles[selected] : homeTitle}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{[...new Set((sites ?? []).map(site => site.projectName))].join(" · ")}</p>
        </div>
        {sitesError && <p role="alert" className="text-sm text-destructive">{loadError} <Button variant="link" onClick={() => void qc.invalidateQueries({ queryKey: ["my-stamp-sites"] })}>{retry}</Button></p>}
        {!selected && <div className="grid grid-cols-2 gap-3 sm:gap-4" aria-label={homeTitle}>
          {(loadingSites ? ["stamp", "schedule", "vacant", "hours"] as StaffView[] : availableViews).map(key => {
            const Icon = icons[key];
            return <Button key={key} variant="outline" asChild className={`relative h-auto min-h-44 items-start justify-start whitespace-normal rounded-lg p-4 text-left shadow-none transition-colors sm:min-h-48 sm:p-5 ${key === "stamp" ? "border-primary/40 bg-primary/10 hover:bg-primary/15" : key === "vacant" ? "bg-brand-accent/20 hover:bg-brand-accent/30" : "bg-card"}`}>
              <Link to="/mina-pass" search={{ view: key }}>
                <span className="flex h-full w-full min-w-0 flex-col items-start gap-3">
                  <Icon className="size-6! text-primary" aria-hidden="true" />
                  <span className="text-base font-semibold leading-snug">{titles[key]}</span>
                  <span className="text-sm font-normal leading-relaxed text-muted-foreground">{loadingSites || isLoading ? "…" : sitesError || shiftsError ? "—" : summaries[key]}</span>
                </span>
                <ArrowUpRight className="absolute right-3 top-4 size-4 text-muted-foreground" aria-hidden="true" />
              </Link>
            </Button>;
          })}
        </div>}
        {selected === "stamp" && <><MyStampCard />{!loadingSites && !sitesError && !sites?.length && <p className="text-sm text-muted-foreground">Din chef behöver lägga upp dig med samma e-postadress som du loggar in med.</p>}</>}
        {selected === "hours" && <section className="space-y-5">
          <div className="flex items-center justify-between gap-2">
            <Button variant="outline" size="icon" disabled={monthOffset <= -2} aria-label={new Date(monthDate.getFullYear(), monthDate.getMonth() - 1, 1).toLocaleDateString(lang, { month: "long", year: "numeric" })} onClick={() => setMonthOffset(n => n - 1)}><ChevronLeft /></Button>
            <span className="font-medium capitalize">{monthDate.toLocaleDateString(lang, { month: "long", year: "numeric" })}</span>
            <Button variant="outline" size="icon" disabled={monthOffset === 0} aria-label={new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 1).toLocaleDateString(lang, { month: "long", year: "numeric" })} onClick={() => setMonthOffset(n => n + 1)}><ChevronRight /></Button>
          </div>
          <div className="border-b border-border pb-5"><p className="text-3xl font-semibold tabular-nums">{formatHours(workedHours)} h</p><p className="mt-1 text-sm text-muted-foreground">{completed}</p></div>
          {(sites ?? []).some(site => site.pendingReview) && <p className="text-sm text-muted-foreground">{reviewPending}</p>}
          {days.length === 0 ? <p className="text-sm text-muted-foreground">{noCompleted}</p> : <ul className="divide-y divide-border">{days.sort((a, b) => b.date.localeCompare(a.date)).map(d => <li key={`${d.id}-${d.date}`} className="flex items-center justify-between gap-3 py-3"><div><p className="text-sm font-medium">{new Date(`${d.date}T12:00:00`).toLocaleDateString(lang, { weekday: "short", day: "numeric", month: "short" })}</p><p className="text-xs text-muted-foreground">{d.name}</p></div><span className="font-medium tabular-nums">{formatHours(d.hours)} h</span></li>)}</ul>}
        </section>}
        {(selected === "schedule" || selected === "vacant") && <>
        {shiftsError && <p role="alert" className="text-sm text-destructive">{loadError} <Button variant="link" onClick={() => void refresh()}>{retry}</Button></p>}

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => move(-1)} aria-label="Föregående vecka"><ChevronLeft className="h-4 w-4" /></Button>
          <span className="text-sm font-medium">{week.toLocaleDateString("sv-SE", { day: "numeric", month: "short" })} – {end.toLocaleDateString("sv-SE", { day: "numeric", month: "short" })}</span>
          <Button variant="outline" size="sm" onClick={() => move(1)} aria-label="Nästa vecka"><ChevronRight className="h-4 w-4" /></Button>
        </div>

        {selected === "vacant" && vacant.length > 0 && (
          <section className="space-y-2" aria-labelledby="vacant-title">
            <h2 id="vacant-title" className="text-sm font-semibold">{vacantTitle}</h2>
            <p className="text-xs text-muted-foreground">Chefen söker någon som kan ta passet. Den första som tackar ja får det.</p>
            {vacant.map((s) => (
              <div key={s.id} data-dept={departmentKey(s.department)} data-open="true" className="shift-card grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg p-3">
                <div className="min-w-0">
                  <div className="font-semibold first-letter:uppercase">{dayLabel(s)}</div>
                  <div className="text-sm tabular-nums">{t5(s.start_time)}–{t5(s.end_time)}</div>
                  <div className="truncate text-xs text-muted-foreground">{s.department} · {s.project_name}{s.swap_note ? ` · ${s.swap_note}` : ""}</div>
                </div>
                <Button size="sm" disabled={!s.swap_id} onClick={() => run(supabase.rpc("accept_shift_swap", { _swap_id: s.swap_id ?? "" }), "Passet är ditt – det ligger nu bland dina pass")}>Ta passet</Button>
              </div>
            ))}
          </section>
        )}

        {selected === "schedule" && mine.length > 0 && <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">{mine.length} pass</span> · {hours.toLocaleString("sv-SE", { maximumFractionDigits: 1 })} timmar under perioden</p>}

        {selected === "schedule" && (isLoading ? <p className="text-sm text-muted-foreground">Laddar…</p> : mine.length === 0 ? (
          <p className="text-sm text-muted-foreground">Inga pass hittades. Din chef behöver lägga upp dig med samma e-postadress som du loggar in med och publicera schemat.</p>
        ) : (
          <ul className="space-y-2">
            {mine.map((s) => (
              <li key={s.id} data-dept={departmentKey(s.department)} className="shift-card rounded-lg p-3">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold first-letter:uppercase">{dayLabel(s)}</div>
                    <div className="text-sm tabular-nums">{t5(s.start_time)}–{t5(s.end_time)} · {shiftHours(s).toLocaleString("sv-SE", { maximumFractionDigits: 1 })} h</div>
                    <div className="truncate text-xs text-muted-foreground">{s.department} · {s.project_name}{s.note ? ` · ${s.note}` : ""}</div>
                  </div>
                  {!s.swap_id ? (
                    <Button size="sm" variant="outline" className="bg-card" onClick={() => { setOffer(s); setTarget(""); setNote(""); }}><Repeat className="h-4 w-4 mr-1" />Byt pass</Button>
                  ) : s.swap_open ? null : (
                    <Button size="sm" variant="ghost" disabled={!s.swap_id} onClick={() => run(supabase.rpc("cancel_shift_swap", { _swap_id: s.swap_id ?? "" }), "Bytet är återkallat")}>Återkalla</Button>
                  )}
                </div>
                {s.swap_status === "offered" && s.swap_open && <p className="mt-2 text-xs text-muted-foreground">Chefen söker en ersättare för passet. Det är ditt tills någon tar det.</p>}
                {s.swap_status === "offered" && !s.swap_open && <p className="mt-2 text-xs text-muted-foreground">Erbjudet för byte – väntar på kollega.</p>}
                {s.swap_status === "accepted" && <p className="mt-2 text-xs text-primary">En kollega har tackat ja – väntar på chefens godkännande.</p>}
              </li>
            ))}
          </ul>
        ))}

        {selected === "vacant" && vacant.length === 0 && open.length === 0 && !isLoading && <p className="text-sm text-muted-foreground">{noVacant}</p>}
        {selected === "vacant" && open.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-sm font-semibold">Pass som kollegor vill byta bort</h2>
            {open.map((s) => (
              <div key={s.id} data-dept={departmentKey(s.department)} className="shift-card grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg p-3">
                <div className="min-w-0">
                  <div className="font-semibold first-letter:uppercase">{dayLabel(s)} · {t5(s.start_time)}–{t5(s.end_time)}</div>
                  <div className="text-xs text-muted-foreground">{s.employee_name} · {s.department}</div>
                </div>
                <Button size="sm" disabled={!s.swap_id} onClick={() => run(supabase.rpc("accept_shift_swap", { _swap_id: s.swap_id ?? "" }), "Skickat till chefen för godkännande")}>Jag tar passet</Button>
              </div>
            ))}
          </div>
        )}
        </>}
      </div>

      <Dialog open={!!offer} onOpenChange={(o) => { if (!o) setOffer(null); }}>
        <FormDialogContent className="theme-loggen max-w-sm">
          <DialogHeader><DialogTitle className="text-base">Erbjud passbyte</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="swap-target">Till vem?</Label>
              <select id="swap-target" value={target} onChange={(e) => setTarget(e.target.value)} className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                <option value="">Alla kollegor</option>
                {(colleagues ?? []).filter((c) => c.project_id === offer?.project_id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="swap-note">Meddelande (valfritt)</Label>
              <Input id="swap-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="T.ex. kan inte p.g.a. tenta" />
            </div>
            <Button className="w-full" onClick={async () => {
              if (!offer) return;
              await run(supabase.rpc("offer_shift_swap", { _shift_id: offer.id, _target: (target || null) as string, _note: note }), "Passet är erbjudet");
              setOffer(null);
            }}>Skicka förfrågan</Button>
          </div>
        </FormDialogContent>
      </Dialog>
    </AppShell>
  );
}
