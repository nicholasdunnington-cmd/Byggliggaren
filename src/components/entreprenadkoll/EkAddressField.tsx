import { useEffect, useId, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { searchEkAddresses } from "@/lib/ek-address.functions";
import { ekAddressParts, ekAddressWithNumber, fetchEkAddressesDirect, type EkAddressResult } from "@/lib/ek-address";
import { useListAboveKeyboard } from "./ek-suggest-fit";

export function EkAddressField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId();
  const numberInput = useRef<HTMLInputElement>(null);
  const parts = ekAddressParts(value);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const search = useServerFn(searchEkAddresses);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const list = useRef<HTMLUListElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open || value.trim().length < 3) { setQuery(""); return; }
    const timer = window.setTimeout(() => setQuery(value.trim()), 120);
    return () => window.clearTimeout(timer);
  }, [value, open]);
  const result = useQuery({
    queryKey: ["ek-address-suggestions", query],
    // Straight from the browser first (fastest); the server route is only the fallback when that call fails.
    queryFn: async ({ signal }): Promise<EkAddressResult> => {
      const viaBrowser = await fetchEkAddressesDirect(query, signal);
      if (viaBrowser.status === "ok" || signal.aborted) return viaBrowser;
      try { return await search({ data: { query } }); } catch { return viaBrowser; }
    },
    enabled: open && query.length >= 3,
    // Earlier suggestions stay while the next search runs, so the list does not blink away between keystrokes.
    placeholderData: keepPreviousData,
    staleTime: q => q.state.data?.status === "ok" ? 5 * 60_000 : 0,
    gcTime: 5 * 60_000, retry: false, refetchOnWindowFocus: false,
  });
  const current = query === value.trim() && !result.isPlaceholderData;
  const hits = query.length >= 3 ? result.data?.suggestions ?? [] : [];
  const visible = open && value.trim().length >= 3;
  useEffect(() => {
    const container = list.current;
    const option = container?.children.item(active) as HTMLElement | null;
    if (!container || !option) return;
    if (option.offsetTop < container.scrollTop) container.scrollTop = option.offsetTop;
    else if (option.offsetTop + option.offsetHeight > container.scrollTop + container.clientHeight) container.scrollTop = option.offsetTop + option.offsetHeight - container.clientHeight;
  }, [active]);
  useListAboveKeyboard(visible, hits.length, box, panel);
  const select = (address: string) => {
    const selected = ekAddressParts(address);
    onChange(!selected.number && parts.number ? ekAddressWithNumber(address, parts.number) : address);
    setOpen(false); setActive(-1);
    if (!selected.number && !parts.number) numberInput.current?.focus();
  };
  return <div ref={box} className="ek-field relative">
    <div className="ek-address-controls"><div className="ek-field">
    <label htmlFor={id}>Adress där jobbet görs</label>
    <input id={id} role="combobox" aria-autocomplete="list" aria-expanded={visible} aria-controls={visible ? `${id}-list` : undefined} aria-activedescendant={active >= 0 && hits[active] ? `${id}-option-${active}` : undefined}
      maxLength={200} autoComplete="off" value={parts.street} placeholder="Storgatan"
      onChange={e => {
        const typed = ekAddressParts(e.target.value);
        const line = typed.number ? e.target.value : [e.target.value, parts.number].filter(Boolean).join(" ");
        onChange(typed.place ? line : [line, parts.place].filter(Boolean).join(", "));
        setOpen(true); setActive(-1);
      }}
      onFocus={() => { setOpen(true); setActive(-1); }} onBlur={() => { setOpen(false); setActive(-1); }}
      onKeyDown={e => {
        if (e.key === "Escape") { e.preventDefault(); setOpen(false); setActive(-1); }
        else if (visible && hits.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
          e.preventDefault(); setActive(previous => e.key === "ArrowDown" ? (previous + 1) % hits.length : (previous <= 0 ? hits.length - 1 : previous - 1));
        } else if (visible && e.key === "Enter") {
          e.preventDefault(); const hit = hits[active]; if (hit) select(hit.address); else setOpen(false);
        }
      }} />
    </div><label className="ek-field" htmlFor={`${id}-number`}>Nr<input ref={numberInput} id={`${id}-number`} aria-label="Husnummer" maxLength={12} autoComplete="off" value={parts.number} placeholder="11" onChange={e => onChange(ekAddressWithNumber(value, e.target.value))} /></label></div>
    {parts.place && <p className="ek-address-place">{value}</p>}
    {visible && <div ref={panel} className="ek-address-list">
      <ul ref={list} id={`${id}-list`} role="listbox" aria-label="Adressförslag" className="relative max-h-[200px] overflow-y-auto">
        {hits.map((hit, index) => <li key={hit.address} id={`${id}-option-${index}`} role="option" aria-selected={active === index}
          className={`cursor-pointer px-3 py-2 text-sm font-normal ${active === index ? "bg-muted" : ""}`}
          onPointerDown={e => { touch.current = { x: e.clientX, y: e.clientY }; e.preventDefault(); }}
          onPointerUp={e => { const start = touch.current; touch.current = null; if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 10) select(hit.address); }}
          onPointerCancel={() => { touch.current = null; }} onClick={() => select(hit.address)} onPointerMove={e => { if (e.pointerType === "mouse") setActive(index); }}>
          <span className="block font-semibold">{hit.street}</span><span className="block text-xs text-muted-foreground">{hit.place}</span>
        </li>)}
      </ul>
      {!hits.length && <p role="status" className="px-3 py-3 text-xs font-normal text-muted-foreground">{!current || result.isFetching ? "Söker adresser…" : result.isError || result.data?.status === "unavailable" ? "Adressökningen är inte tillgänglig. Du kan skriva adressen själv." : "Inga adressförslag. Lägg till ort eller skriv adressen själv."}</p>}
      {current && !result.isFetching && (result.isError || result.data?.status === "unavailable") && <button type="button" className="min-h-11 px-3 text-sm underline" onPointerDown={e => e.preventDefault()} onClick={() => { void result.refetch(); }}>Försök igen</button>}
      <p className="border-t border-border px-3 py-1.5 text-[10px] font-normal text-muted-foreground">Photon · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" onPointerDown={e => e.preventDefault()} className="underline">OpenStreetMap</a></p>
    </div>}
  </div>;
}