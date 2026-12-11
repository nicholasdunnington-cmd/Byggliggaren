import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { getSiteBrand } from "@/lib/site-brand";
import { ChevronLeft, ChevronRight, Repeat } from "lucide-react";
import { departmentKey, shiftHours } from "@/lib/restaurant-shifts";
import { MyStampCard } from "@/components/personalloggen/MyStampCard";

export const Route = createFileRoute("/mina-pass")({
  // Sessionen finns bara i webbläsaren; kontrollen på servern skickade alltid via inloggningssidan.
  ssr: false,
  head: () => ({ meta: [{ title: "Mina pass – restaurangboken.se" }, { name: "robots", content: "noindex" }] }),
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
  const [week, setWeek] = useState(() => mondayOf(new Date()));
  const [offer, setOffer] = useState<MyShift | null>(null);
  const [target, setTarget] = useState("");
  const [note, setNote] = useState("");
  const end = useMemo(() => { const d = new Date(week); d.setDate(d.getDate() + 13); return d; }, [week]);
  const from = ymd(week), to = ymd(end);

  const { data: shifts, isLoading } = useQuery({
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

  const mine = (shifts ?? []).filter((s) => s.is_mine);
  // Lediga pass som chefen lagt ut tas direkt; byten som en kollega erbjuder godkänns av chefen.
  const vacant = (shifts ?? []).filter((s) => !s.is_mine && s.swap_open);
  const open = (shifts ?? []).filter((s) => !s.is_mine && !s.swap_open);
  const hours = mine.reduce((sum, s) => sum + shiftHours(s), 0);
  const dayLabel = (s: MyShift) => new Date(`${s.shift_date}T12:00:00`).toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "short" });
  const move = (n: number) => { const d = new Date(week); d.setDate(d.getDate() + n * 7); setWeek(d); };

  return (
    <AppShell>
      <div className="space-y-6 max-w-xl">
        <div>
          <h1 className="text-xl font-semibold">Mina pass</h1>
          <p className="text-sm text-muted-foreground">Dina publicerade pass de kommande två veckorna.</p>
        </div>
        <MyStampCard />
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => move(-1)} aria-label="Föregående vecka"><ChevronLeft className="h-4 w-4" /></Button>
          <span className="text-sm font-medium">{week.toLocaleDateString("sv-SE", { day: "numeric", month: "short" })} – {end.toLocaleDateString("sv-SE", { day: "numeric", month: "short" })}</span>
          <Button variant="outline" size="sm" onClick={() => move(1)} aria-label="Nästa vecka"><ChevronRight className="h-4 w-4" /></Button>
        </div>

        {vacant.length > 0 && (
          <section className="space-y-2" aria-labelledby="vacant-title">
            <h2 id="vacant-title" className="text-sm font-semibold">Lediga pass</h2>
            <p className="text-xs text-muted-foreground">Chefen söker någon som kan ta passet. Den första som tackar ja får det.</p>
            {vacant.map((s) => (
              <div key={s.id} data-dept={departmentKey(s.department)} data-open="true" className="shift-card grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl p-3">
                <div className="min-w-0">
                  <div className="font-semibold first-letter:uppercase">{dayLabel(s)}</div>
                  <div className="text-sm tabular-nums">{t5(s.start_time)}–{t5(s.end_time)}</div>
                  <div className="truncate text-xs text-muted-foreground">{s.department} · {s.project_name}{s.swap_note ? ` · ${s.swap_note}` : ""}</div>
                </div>
                <Button size="sm" onClick={() => run(supabase.rpc("accept_shift_swap", { _swap_id: s.swap_id! }), "Passet är ditt – det ligger nu bland dina pass")}>Ta passet</Button>
              </div>
            ))}
          </section>
        )}

        {mine.length > 0 && <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">{mine.length} pass</span> · {hours.toLocaleString("sv-SE", { maximumFractionDigits: 1 })} timmar under perioden</p>}

        {isLoading ? <p className="text-sm text-muted-foreground">Laddar…</p> : mine.length === 0 ? (
          <p className="text-sm text-muted-foreground">Inga pass hittades. Din chef behöver lägga upp dig med samma e-postadress som du loggar in med och publicera schemat.</p>
        ) : (
          <ul className="space-y-2">
            {mine.map((s) => (
              <li key={s.id} data-dept={departmentKey(s.department)} className="shift-card rounded-xl p-3">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold first-letter:uppercase">{dayLabel(s)}</div>
                    <div className="text-sm tabular-nums">{t5(s.start_time)}–{t5(s.end_time)} · {shiftHours(s).toLocaleString("sv-SE", { maximumFractionDigits: 1 })} h</div>
                    <div className="truncate text-xs text-muted-foreground">{s.department} · {s.project_name}{s.note ? ` · ${s.note}` : ""}</div>
                  </div>
                  {!s.swap_id ? (
                    <Button size="sm" variant="outline" className="bg-card" onClick={() => { setOffer(s); setTarget(""); setNote(""); }}><Repeat className="h-4 w-4 mr-1" />Byt pass</Button>
                  ) : s.swap_open ? null : (
                    <Button size="sm" variant="ghost" onClick={() => run(supabase.rpc("cancel_shift_swap", { _swap_id: s.swap_id! }), "Bytet är återkallat")}>Återkalla</Button>
                  )}
                </div>
                {s.swap_status === "offered" && s.swap_open && <p className="mt-2 text-xs text-muted-foreground">Chefen söker en ersättare för passet. Det är ditt tills någon tar det.</p>}
                {s.swap_status === "offered" && !s.swap_open && <p className="mt-2 text-xs text-muted-foreground">Erbjudet för byte – väntar på kollega.</p>}
                {s.swap_status === "accepted" && <p className="mt-2 text-xs text-primary">En kollega har tackat ja – väntar på chefens godkännande.</p>}
              </li>
            ))}
          </ul>
        )}

        {open.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-sm font-semibold">Pass som kollegor vill byta bort</h2>
            {open.map((s) => (
              <div key={s.id} data-dept={departmentKey(s.department)} className="shift-card grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl p-3">
                <div className="min-w-0">
                  <div className="font-semibold first-letter:uppercase">{dayLabel(s)} · {t5(s.start_time)}–{t5(s.end_time)}</div>
                  <div className="text-xs text-muted-foreground">{s.employee_name} · {s.department}</div>
                </div>
                <Button size="sm" onClick={() => run(supabase.rpc("accept_shift_swap", { _swap_id: s.swap_id! }), "Skickat till chefen för godkännande")}>Jag tar passet</Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!offer} onOpenChange={(o) => { if (!o) setOffer(null); }}>
        <DialogContent className="max-w-sm">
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
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
