import { useEffect, useId, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { searchEkBrf } from "@/lib/ek-brf.functions";
import { looksLikeOrgNr } from "@/lib/ek-brf";
import { useListAboveKeyboard } from "./ek-suggest-fit";

/**
 * One field for the housing cooperative: type its name and pick it to get the organisation number, or type the
 * number yourself. The chosen cooperative's name is shown discreetly beside the label.
 */
export function EkBrfField({ orgNr, name, near, wide = false, onChange }: { orgNr: string; name: string; near: string; wide?: boolean; onChange: (patch: { brf_org_nr: string; brf_name: string }) => void }) {
  const id = useId();
  const touch = useRef<{ x: number; y: number } | null>(null);
  const search = useServerFn(searchEkBrf);
  const value = orgNr || name;
  const typed = orgNr ? "" : name.trim();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  useEffect(() => {
    setQuery("");
    if (!open || typed.length < 3) return;
    const timer = window.setTimeout(() => setQuery(typed), 700);
    return () => window.clearTimeout(timer);
  }, [typed, open]);
  const result = useQuery({
    queryKey: ["ek-brf-suggestions", query, near.trim()],
    queryFn: () => search({ data: { query, near: near.trim().slice(0, 200) } }),
    enabled: open && query.length >= 3 && query === typed,
    staleTime: 5 * 60_000, gcTime: 5 * 60_000, retry: false, refetchOnWindowFocus: false,
  });
  const current = query === typed;
  const hits = current ? result.data?.suggestions ?? [] : [];
  const visible = open && typed.length >= 3;
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useListAboveKeyboard(visible, hits.length, box, panel);
  const select = (hit: { name: string; orgNr: string }) => { onChange({ brf_org_nr: hit.orgNr, brf_name: hit.name }); setOpen(false); setActive(-1); };
  return <div ref={box} className="ek-field relative">
    <label htmlFor={id} className="flex min-w-0 items-baseline gap-2">
      <span className="shrink-0">Förening</span>
      {orgNr && name && <em id={`${id}-name`} className="min-w-0 truncate text-xs font-normal text-muted-foreground">{name}</em>}
    </label>
    <input id={id} role="combobox" aria-label="Förening, namn eller organisationsnummer" aria-describedby={orgNr && name ? `${id}-name` : undefined} aria-autocomplete="list" aria-expanded={visible} aria-controls={visible ? `${id}-list` : undefined} aria-activedescendant={active >= 0 && hits[active] ? `${id}-option-${active}` : undefined}
      maxLength={120} autoComplete="off" value={value} placeholder="Namn eller org.nr"
      onChange={e => {
        const text = e.target.value;
        onChange(looksLikeOrgNr(text) ? { brf_org_nr: text.slice(0, 20), brf_name: "" } : { brf_org_nr: "", brf_name: text });
        setOpen(true); setActive(-1);
      }}
      onFocus={() => { setOpen(true); setActive(-1); }} onBlur={() => { setOpen(false); setActive(-1); }}
      onKeyDown={e => {
        if (e.key === "Escape") { e.preventDefault(); setOpen(false); setActive(-1); }
        else if (visible && hits.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
          e.preventDefault(); setActive(previous => e.key === "ArrowDown" ? (previous + 1) % hits.length : (previous <= 0 ? hits.length - 1 : previous - 1));
        } else if (visible && e.key === "Enter") {
          e.preventDefault(); const hit = hits[active]; if (hit) select(hit); else setOpen(false);
        }
      }} />
    {visible && <div ref={panel} className={`ek-brf-list ${wide ? "ek-brf-list-wide" : ""}`}>
      <ul id={`${id}-list`} role="listbox" aria-label="Föreningar">
        {hits.map((hit, index) => <li key={hit.orgNr} id={`${id}-option-${index}`} role="option" aria-selected={active === index}
          className={`cursor-pointer px-3 py-2 text-sm font-normal ${active === index ? "bg-muted" : ""}`}
          onPointerDown={e => { touch.current = { x: e.clientX, y: e.clientY }; e.preventDefault(); }}
          onPointerUp={e => { const start = touch.current; touch.current = null; if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) select(hit); }}
          onPointerCancel={() => { touch.current = null; }} onClick={() => select(hit)} onPointerMove={e => { if (e.pointerType === "mouse") setActive(index); }}>
          <span className="block truncate font-semibold">{hit.name}</span><span className="block text-xs text-muted-foreground">{hit.city ? `${hit.city} · ` : ""}{hit.orgNr}</span>
        </li>)}
      </ul>
      {!hits.length && <p role="status" className="px-3 py-3 text-xs font-normal text-muted-foreground">{!current || result.isFetching ? "Söker föreningar…" : result.isError || result.data?.status === "unavailable" ? "Sökningen är inte tillgänglig just nu. Skriv org.nr själv, eller låt kunden fylla i det." : "Ingen förening med det namnet. Skriv org.nr själv, eller låt kunden fylla i det."}</p>}
      <p className="border-t border-border px-3 py-1.5 text-[10px] font-normal text-muted-foreground">Källa: SCB:s företagsregister</p>
    </div>}
  </div>;
}
