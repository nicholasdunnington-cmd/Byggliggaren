import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";
import { radiusRing, type MapPosition } from "@/lib/project-map";

export default function ProjectMapCanvas({ position, radius, onMove, interactive }: {
  position: MapPosition; radius?: number; onMove?: (p: MapPosition) => void; interactive: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);
  const callback = useRef(onMove);
  callback.current = onMove;
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!container.current) return;
    maplibregl.setWorkerUrl(workerUrl);
    let instance: maplibregl.Map;
    try {
      instance = new maplibregl.Map({ container: container.current, style: "https://tiles.openfreemap.org/styles/positron", center: [position.lng, position.lat], zoom: 15, attributionControl: { compact: true } });
    } catch { setFailed(true); return; }
    map.current = instance;
    const pin = document.createElement("div");
    pin.className = "project-map-pin";
    pin.setAttribute("aria-label", "Projektets position");
    marker.current = new maplibregl.Marker({ element: pin }).setLngLat([position.lng, position.lat]).addTo(instance);
    marker.current.on("dragend", () => { const p = marker.current?.getLngLat(); if (p) callback.current?.({ lat: p.lat, lng: p.lng }); });
    instance.scrollZoom.disable();
    const resize = new ResizeObserver(() => instance.resize());
    resize.observe(container.current);
    instance.on("error", () => setFailed(true));
    instance.on("load", () => { setFailed(false); setReady(true); });
    return () => { resize.disconnect(); instance.remove(); map.current = null; marker.current = null; };
  }, []);
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    marker.current?.setLngLat([position.lng, position.lat]);
    marker.current?.setDraggable(interactive && !!onMove);
    if (interactive) { m.dragPan.enable(); m.touchZoomRotate.enable(); m.doubleClickZoom.enable(); }
    else { m.dragPan.disable(); m.touchZoomRotate.disable(); m.doubleClickZoom.disable(); }
    const draw = () => {
      const coordinates = radiusRing(position, radius ?? 1);
      const data: { type: "Feature"; properties: Record<string, never>; geometry: { type: "Polygon"; coordinates: number[][][] } } = { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [coordinates] } };
      const source = m.getSource("radius") as maplibregl.GeoJSONSource | undefined;
      if (source) source.setData(data);
      else {
        m.addSource("radius", { type: "geojson", data });
        const color = container.current ? getComputedStyle(container.current).getPropertyValue("--map-accent").trim() : "#33485E";
        m.addLayer({ id: "radius-fill", type: "fill", source: "radius", paint: { "fill-color": color, "fill-opacity": radius ? 0.12 : 0 } });
        m.addLayer({ id: "radius-border", type: "line", source: "radius", paint: { "line-color": color, "line-width": radius ? 2 : 0 } });
      }
      m.setPaintProperty("radius-fill", "fill-opacity", radius ? 0.12 : 0);
      m.setPaintProperty("radius-border", "line-width", radius ? 2 : 0);
      if (radius) {
        const bounds = new maplibregl.LngLatBounds();
        coordinates.forEach(p => bounds.extend(p));
        m.fitBounds(bounds, { padding: 30, maxZoom: 16, duration: 0 });
      } else m.jumpTo({ center: [position.lng, position.lat] });
    };
    if (m.isStyleLoaded()) draw(); else m.once("load", draw);
    return () => { m.off("load", draw); };
  }, [position.lat, position.lng, radius, interactive, onMove]);
  return <div className="relative h-[200px]">
    <div ref={container} className="h-full w-full" role="region" aria-label="Karta över projektadressen" data-map-ready={ready} />
    {interactive && <div className="absolute left-2 top-2 flex flex-col gap-1">
      <button type="button" aria-label="Zooma in kartan" className="rounded-md border bg-background px-3 py-1 text-lg" onClick={() => map.current?.zoomIn()}>+</button>
      <button type="button" aria-label="Zooma ut kartan" className="rounded-md border bg-background px-3 py-1 text-lg" onClick={() => map.current?.zoomOut()}>−</button>
    </div>}
    {failed && <p role="status" className="absolute inset-x-2 top-2 rounded-md bg-background p-2 text-xs">Kartan kunde inte laddas. Adressen kan fortfarande sparas.</p>}
  </div>;
}
