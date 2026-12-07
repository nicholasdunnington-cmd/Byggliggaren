import { readAppMode } from "@/lib/app-mode";

/** Browser-safe: i App Store-appen lämnas filer till telefonens delningsruta; annars vanlig nedladdning. */
export function sharesThroughPhone(env: { native: boolean; canShareFile: boolean }) {
  return env.native && env.canShareFile;
}

/** Anropas direkt av ett tryck när filen är klar, så att telefonen tillåter delningsrutan. */
export async function deliverFile(blob: Blob, filename: string) {
  const file = new File([blob], filename, { type: blob.type });
  const canShareFile = typeof navigator !== "undefined" && navigator.canShare?.({ files: [file] }) === true;
  if (sharesThroughPhone({ native: readAppMode().native, canShareFile })) {
    try { await navigator.share({ files: [file], title: filename }); return; }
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
