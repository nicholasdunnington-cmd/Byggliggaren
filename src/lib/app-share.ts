import { readAppMode } from "@/lib/app-mode";
import { nativePlugin } from "@/lib/native-bridge";

/** Browser-safe: i App Store-appen lämnas filer till telefonens delningsruta; annars vanlig nedladdning. */
export function sharesThroughPhone(env: { native: boolean; canShareFile: boolean }) {
  return env.native && env.canShareFile;
}

/** Filtypen utan tillägg som ";charset=utf-8", som telefonens delningsruta inte känner igen. */
export function shareFileType(type: string) {
  return type.split(";")[0]?.trim().toLowerCase() ?? "";
}

/** Filen som text för appskalets filfunktion, i bitar så att stora filer inte fyller anropsstacken. */
export async function blobBase64(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/**
 * Appskalet: filen sparas först i appens tillfälliga mapp och delas därifrån, så att mottagande app
 * (Filer, Mejl, Numbers) hinner läsa hela innehållet. Äldre appversioner saknar funktionen och får "unavailable".
 */
async function shareThroughShell(blob: Blob, filename: string): Promise<"done" | "unavailable"> {
  const files = nativePlugin("Filesystem");
  const share = nativePlugin("Share");
  if (!files || !share) return "unavailable";
  try {
    const written = (await files.call("writeFile", { path: filename, data: await blobBase64(blob), directory: "CACHE" })) as { uri?: string } | null;
    if (!written?.uri) return "unavailable";
    await share.call("share", { files: [written.uri], dialogTitle: filename });
    return "done";
  } catch (error) {
    return /cancel/i.test(String((error as { message?: unknown } | null)?.message ?? error)) ? "done" : "unavailable";
  }
}

/** Anropas direkt av ett tryck när filen är klar, så att telefonen tillåter delningsrutan. */
export async function deliverFile(blob: Blob, filename: string) {
  const native = readAppMode().native;
  if (native && (await shareThroughShell(blob, filename)) === "done") return;
  const file = new File([blob], filename, { type: shareFileType(blob.type) });
  const canShareFile = typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] }) === true;
  if (sharesThroughPhone({ native, canShareFile })) {
    try { await navigator.share({ files: [file] }); return; }
    catch (error) { if ((error as DOMException).name === "AbortError") return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
