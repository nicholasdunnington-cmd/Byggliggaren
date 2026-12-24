import { useEffect, type RefObject } from "react";

/**
 * Suggestion lists open under their field. On a phone the keyboard covers that space, so the page is moved up just
 * enough for the whole list to show above the keyboard, never so far that the field itself leaves the screen.
 */
export function useListAboveKeyboard(visible: boolean, rows: number, box: RefObject<HTMLElement | null>, panel: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!visible) return;
    const viewport = window.visualViewport;
    const fit = () => {
      const field = box.current, shown = panel.current;
      if (!field || !shown) return;
      const top = viewport?.offsetTop ?? 0;
      const height = viewport?.height ?? window.innerHeight;
      const header = document.querySelector(".ha-header")?.getBoundingClientRect().bottom ?? 0;
      const over = shown.getBoundingClientRect().bottom + 8 - (top + height);
      const room = field.getBoundingClientRect().top - Math.max(top, header) - 8;
      const move = Math.min(over, room);
      if (move > 1) window.scrollBy(0, move);
    };
    const frame = window.requestAnimationFrame(fit);
    viewport?.addEventListener("resize", fit);
    return () => { window.cancelAnimationFrame(frame); viewport?.removeEventListener("resize", fit); };
  }, [visible, rows, box, panel]);
}
