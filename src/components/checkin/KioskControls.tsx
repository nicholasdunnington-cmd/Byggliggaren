import { useEffect, useState } from "react";
import { Maximize, Minimize, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { workerPagesDict } from "@/lib/worker-pages-i18n";

export function KioskControls({ lang }: { lang?: string }) {
  const p = workerPagesDict(lang);
  const label = (on: boolean) => (on ? p.exitFullscreen : p.fullscreen);
  const [fullscreen, setFullscreen] = useState(false);
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    let stopped = false;
    let lock: WakeLockSentinel | null = null;
    async function acquire() {
      if (stopped || document.visibilityState !== "visible" || !navigator.wakeLock || lock && !lock.released) return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (stopped) { await next.release(); return; }
        lock = next;
        setAwake(true);
        next.addEventListener("release", () => { if (!stopped) setAwake(false); });
      } catch { setAwake(false); }
    }
    const changed = () => { setFullscreen(!!document.fullscreenElement); void acquire(); };
    void acquire();
    document.addEventListener("visibilitychange", changed);
    document.addEventListener("fullscreenchange", changed);
    return () => { stopped = true; void lock?.release(); document.removeEventListener("visibilitychange", changed); document.removeEventListener("fullscreenchange", changed); };
  }, []);
  async function toggle() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
    } catch { /* The browser may disallow fullscreen; check-in still works. */ }
  }
  return <div className="flex items-center justify-end gap-2 border-b border-border bg-muted/40 px-3 py-2">
    <Sun className={awake ? "h-4 w-4 text-primary" : "h-4 w-4 text-muted-foreground"} aria-hidden="true" />
    <Button variant="ghost" size="icon" onClick={() => void toggle()} aria-label={label(fullscreen)} title={label(fullscreen)}>{fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}</Button>
  </div>;
}
