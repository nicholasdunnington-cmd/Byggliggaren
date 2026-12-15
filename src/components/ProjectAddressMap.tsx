import { lazy, Suspense, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { resolveProjectAddress } from "@/lib/project-location.functions";
import { validPosition, type MapPosition } from "@/lib/project-map";
const Canvas = lazy(() => import("./ProjectMapCanvas"));

export function ProjectAddressMap({ projectId, address, city, initialPosition, radius, brand, formFields = false, onSave }: {
  projectId: string; address: string; city: string; initialPosition: MapPosition | null; radius?: number;
  brand: "byggliggaren" | "personalloggen"; formFields?: boolean; onSave?: (p: MapPosition) => Promise<void>;
}) {
  const [position, setPosition] = useState(initialPosition);
  const [interactive, setInteractive] = useState(false);
  const [changed, setChanged] = useState(false);
  const [message, setMessage] = useState("");
  const resolve = useServerFn(resolveProjectAddress);
  const lookup = useMutation({ mutationFn: resolve, onSuccess: p => {
    if (p) { setPosition(p); setChanged(true); setMessage("Kontrollera att nålen ligger rätt. Du kan justera den."); }
    else setMessage("Adressen hittades inte. Prova med gata, nummer och ort. Uppgifterna kan sparas utan karta.");
  }, onError: () => setMessage("Adressen kunde inte sökas just nu. Uppgifterna kan sparas utan karta.") });
  const save = useMutation({ mutationFn: async () => { if (position && onSave) await onSave(position); }, onSuccess: () => { setChanged(false); setMessage("Positionen sparad."); }, onError: () => setMessage("Positionen kunde inte sparas. Försök igen.") });
  return <div className="project-address-map overflow-hidden rounded-md border border-border bg-muted/20" data-map-brand={brand}>
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
      <span className="text-xs font-medium">Position på kartan{radius ? ` · ${radius} m` : ""}</span>
      <button type="button" className="text-xs text-primary underline underline-offset-2 disabled:opacity-50" disabled={!address.trim() || lookup.isPending} onClick={() => lookup.mutate({ data: { projectId, address, city } })}>{lookup.isPending ? "Söker adress…" : position ? "Sök adress igen" : "Visa på karta"}</button>
    </div>
    {position && <>
      <ClientOnly fallback={<div className="h-[200px] bg-muted" />}><Suspense fallback={<div className="h-[200px] bg-muted" />}>
        <Canvas position={position} {...(radius ? { radius } : {})} interactive={interactive} onMove={p => { if (validPosition(p.lat, p.lng)) { setPosition(p); setChanged(true); setMessage("Nålen justerad. Spara för att använda positionen."); } }} />
      </Suspense></ClientOnly>
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <button type="button" className="text-xs text-primary underline underline-offset-2" onClick={() => setInteractive(!interactive)}>{interactive ? "Lås kartan" : "Justera nålen / zooma"}</button>
        {changed && onSave && <button type="button" disabled={save.isPending} className="text-xs font-medium text-primary underline underline-offset-2" onClick={() => save.mutate()}>{save.isPending ? "Sparar…" : "Spara position"}</button>}
      </div>
    </>}
    {message && <p role="status" className="px-3 pb-2 text-xs text-muted-foreground">{message}</p>}
    {formFields && <><input type="hidden" name="map_lat" value={position?.lat ?? ""} /><input type="hidden" name="map_lng" value={position?.lng ?? ""} /></>}
  </div>;
}
