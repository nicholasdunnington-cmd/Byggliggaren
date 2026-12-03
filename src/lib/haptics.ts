/** Kort vibration som kvitto på en sparad stämpling. Gör ingenting där telefonen saknar stöd. */
export type HapticKind = "in" | "out";
export const HAPTIC_PATTERN: Record<HapticKind, number[]> = { in: [70], out: [45, 70, 45] };

/** iPhone saknar vibrationsfunktionen i webbläsaren; ett osynligt reglage ger ett lätt tryck i nyare versioner. */
function iosTick() {
  const label = document.createElement("label");
  label.setAttribute("aria-hidden", "true");
  label.style.display = "none";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  label.appendChild(input);
  document.head.appendChild(label);
  label.click();
  label.remove();
}

export function haptic(kind: HapticKind): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (typeof navigator.vibrate === "function") return navigator.vibrate(HAPTIC_PATTERN[kind]);
    if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) { iosTick(); return true; }
  } catch { /* en vibration får aldrig störa stämplingen */ }
  return false;
}
