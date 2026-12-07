/**
 * Browser-safe: tunn väg till telefonens egna funktioner i appskalet (Capacitor).
 * Appskalet laddar webbplatsen, så sidan talar med telefonen via den bro skalet lägger in – inget extra paket på webben.
 * Saknas funktionen (vanlig webbläsare eller en äldre appversion) returneras null och sidan fungerar som förut.
 */
type Bridge = {
  isNativePlatform?: () => boolean;
  PluginHeaders?: Array<{ name: string }>;
  nativePromise?: (plugin: string, method: string, options?: unknown) => Promise<unknown>;
  addListener?: (plugin: string, event: string, callback: (data: unknown) => void) => { remove: () => unknown };
};

export type NativePlugin = {
  call: (method: string, options?: unknown) => Promise<unknown>;
  on: (event: string, callback: (data: unknown) => void) => () => void;
};

export function nativePlugin(name: string, win: unknown = typeof window === "undefined" ? undefined : window): NativePlugin | null {
  const cap = (win as { Capacitor?: Bridge } | undefined)?.Capacitor;
  if (!cap || cap.isNativePlatform?.() !== true || typeof cap.nativePromise !== "function") return null;
  if (!cap.PluginHeaders?.some((h) => h.name === name)) return null;
  return {
    call: (method, options) => cap.nativePromise!(name, method, options ?? {}),
    on: (event, callback) => {
      const handle = cap.addListener?.(name, event, callback);
      return () => { try { void handle?.remove(); } catch { /* lyssnaren är redan borta */ } };
    },
  };
}
