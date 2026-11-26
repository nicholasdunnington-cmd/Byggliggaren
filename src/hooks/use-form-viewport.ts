import { useEffect, useState } from "react";

/** Keep form dialogs inside the visible area when the mobile software keyboard opens, so the page never jumps. */
export function useFormViewport(enabled: boolean) {
  const [viewport, setViewport] = useState<{ height: number; top: number }>();
  useEffect(() => {
    if (!enabled || !window.visualViewport) return;
    const visual = window.visualViewport;
    const update = () => setViewport({ height: visual.height, top: visual.offsetTop });
    update();
    visual.addEventListener("resize", update);
    visual.addEventListener("scroll", update);
    return () => {
      visual.removeEventListener("resize", update);
      visual.removeEventListener("scroll", update);
    };
  }, [enabled]);
  if (!enabled || !viewport) return undefined;
  return { maxHeight: `${Math.max(120, viewport.height - 16)}px`, top: `${viewport.top + viewport.height / 2}px` };
}