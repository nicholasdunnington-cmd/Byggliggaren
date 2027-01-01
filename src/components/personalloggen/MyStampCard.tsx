import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, LogIn, LogOut, TabletSmartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LocationHelpDialog } from "@/components/checkin/LocationHelpDialog";
import { detectLang, type Lang } from "@/lib/checkin-i18n";
import { recordCheckIn } from "@/lib/checkin.functions";
import { getPrecisePosition, readLocation, type Pos, type PositionFailure } from "@/lib/checkin-position";
import { getMyStampSites, type MyStampSite } from "@/lib/my-stamp.functions";

const STALE_MS = 16 * 3_600_000;
const clock = (ts: string) => new Date(ts).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" });
const day = (ts: string) => new Date(ts).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
function worked(ts: string, now: number) {
  const minutes = Math.max(0, Math.floor((now - Date.parse(ts)) / 60000));
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

/** Mina pass: in- och utcheckning i den egna mobilen, sparad genom samma väg som QR-incheckningen. */
export function MyStampCard() {
  const qc = useQueryClient();
  const load = useServerFn(getMyStampSites);
  const record = useServerFn(recordCheckIn);
  const { data: sites } = useQuery({ queryKey: ["my-stamp-sites"], queryFn: () => load(), refetchInterval: 60000 });
  const [busy, setBusy] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>("sv");
  const [locationHelp, setLocationHelp] = useState<{ reason: PositionFailure; site: MyStampSite; type: "in" | "out" } | null>(null);
  useEffect(() => { setLang(detectLang()); }, []);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  async function stamp(site: MyStampSite, type: "in" | "out") {
    if (busy) return;
    setBusy(site.employeeId);
    try {
      let pos: Pos | null = null;
      if (site.enforceLocation) {
        let reason: PositionFailure = "unavailable";
        pos = await getPrecisePosition(undefined, (failure) => { reason = failure; });
        if (!pos) { setLocationHelp({ reason, site, type }); return; }
      } else if (site.captureLocation) {
        pos = await readLocation();
      }
      await record({ data: { token: site.token, employeeId: site.employeeId, type, ts: new Date().toISOString(), ...(pos ?? {}) } });
      await qc.invalidateQueries({ queryKey: ["my-stamp-sites"] });
    } catch (e) {
      const text = e instanceof Error ? e.message.split(" / ")[0] ?? "" : "";
      toast.error(/network|fetch|load failed|offline|timeout/i.test(text) || !text ? "Stämplingen sparades inte – kontrollera täckningen och försök igen." : text);
    } finally {
      setBusy(null);
    }
  }

  if (!sites?.length) return null;
  return (
    <section aria-label="In- och utcheckning" className="restaurant-checkin checkin-controls space-y-2">
      <LocationHelpDialog reason={locationHelp?.reason ?? null} lang={lang} restaurant
        onClose={() => setLocationHelp(null)}
        onRetry={() => { if (!locationHelp) return; const { site, type } = locationHelp; setLocationHelp(null); void stamp(site, type); }} />
      {sites.map((site) => {
        const isIn = site.last?.type === "in";
        const stale = isIn && now - Date.parse(site.last!.ts) > STALE_MS;
        const working = busy === site.employeeId;
        return (
          <div key={site.employeeId} className="rounded-xl border border-border bg-card p-4" data-testid="my-stamp-site">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="min-w-0">
                <p className="truncate text-xs text-muted-foreground">{site.projectName}</p>
                <p className="font-semibold">
                  {isIn ? `Incheckad sedan ${day(site.last!.ts) === day(new Date(now).toISOString()) ? "" : `${new Date(site.last!.ts).toLocaleDateString("sv-SE", { day: "numeric", month: "short", timeZone: "Europe/Stockholm" })} `}${clock(site.last!.ts)}` : "Inte incheckad"}
                </p>
                {isIn && !stale && <p className="text-xs tabular-nums text-muted-foreground">{worked(site.last!.ts, now)}</p>}
                {stale && <p className="text-xs text-muted-foreground">Utcheckning saknas från ett tidigare pass.</p>}
              </div>
              {site.method !== "kiosk" && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy !== null}
                  onClick={() => stamp(site, isIn ? "out" : "in")}
                  className={`checkin-action ${isIn ? "checkin-action-out" : "checkin-action-in"} mb-2 h-12 shrink-0 gap-2 rounded-md px-4 text-base font-bold`}
                >
                  {working ? <Loader2 className="h-5 w-5 animate-spin" /> : isIn ? <LogOut className="h-5 w-5" /> : <LogIn className="h-5 w-5" />}
                  {isIn ? "Checka ut" : "Checka in"}
                </Button>
              )}
            </div>
            {site.method !== "kiosk" && stale && (
              <Button type="button" variant="link" size="sm" disabled={busy !== null} className="mt-1 h-auto px-0 text-xs" onClick={() => stamp(site, "in")}>Börja ett nytt pass i stället</Button>
            )}
            {site.method === "kiosk" && (
              <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
                <TabletSmartphone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                Här checkar ni in och ut på den gemensamma stämpelklockan på plats.
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}
