import { CtaPill } from "@/components/CtaPill";

export function StickyMobileCta() {
  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-border bg-background/95 backdrop-blur px-4 py-3 flex items-center justify-between gap-3 shadow-[0_-4px_12px_-4px_rgba(0,0,0,0.08)]">
      <div className="text-sm leading-tight min-w-0">
        <div className="font-semibold text-foreground truncate">249 kr/mån per projekt</div>
        <div className="text-xs text-muted-foreground truncate">Ingen bindningstid</div>
      </div>
      <CtaPill to="/login" size="sm" className="shrink-0">Skapa projekt</CtaPill>
    </div>
  );
}
