import { useEffect, useState } from "react";

/** Next hidden state for a top bar: hides when scrolling down, returns on the first scroll up. */
export function nextHidden(hidden: boolean, lastY: number, y: number, topZone = 80, threshold = 6): boolean {
  if (y <= topZone) return false;
  const delta = y - lastY;
  if (delta > threshold) return true;
  if (delta < -threshold) return false;
  return hidden;
}

export function useHideOnScroll(): boolean {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let lastY = window.scrollY;
    let current = false;
    const onScroll = () => {
      const y = window.scrollY;
      const next = nextHidden(current, lastY, y);
      if (Math.abs(y - lastY) > 6) lastY = y;
      if (next !== current) {
        current = next;
        setHidden(next);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return hidden;
}
