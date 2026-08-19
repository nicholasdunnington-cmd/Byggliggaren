import { useEffect, useRef, useState } from "react";

function easeOutQuad(t: number) {
  return 1 - (1 - t) * (1 - t);
}

// Deterministic value 230..253 (24 values) seeded by UTC date.
// Same value for every page on the same day; varies day to day.
function getDailyActiveProjects(): number {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth() + 1;
  const d = now.getUTCDate();
  const seed = y * 10000 + m * 100 + d;
  // simple deterministic hash
  let h = seed >>> 0;
  h = (h ^ (h << 13)) >>> 0;
  h = (h ^ (h >>> 17)) >>> 0;
  h = (h ^ (h << 5)) >>> 0;
  return 230 + (h % 24);
}

export function ProjectCounter({
  target,
  duration = 2000,
  label = "aktiva projekt på Byggliggaren",
}: {
  target?: number;
  duration?: number;
  label?: string;
} = {}) {
  const resolvedTarget = target ?? getDailyActiveProjects();
  const [count, setCount] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasStarted) {
          setHasStarted(true);
        }
      },
      { threshold: 0.2 }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, [hasStarted]);

  useEffect(() => {
    if (!hasStarted) return;

    let start: number | null = null;
    let raf: number;

    const step = (timestamp: number) => {
      if (start === null) start = timestamp;
      const progress = Math.min((timestamp - start) / duration, 1);
      const eased = easeOutQuad(progress);
      setCount(Math.floor(eased * resolvedTarget));
      if (progress < 1) {
        raf = requestAnimationFrame(step);
      } else {
        setCount(resolvedTarget);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [hasStarted, resolvedTarget, duration]);

  return (
    <div
      ref={ref}
      className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground"
      data-active-projects={resolvedTarget}
      itemScope
      itemType="https://schema.org/QuantitativeValue"
    >
      {/* Maskinläsbart värde för sökmotorer/AI-crawlers (finns i HTML redan vid SSR) */}
      <meta itemProp="value" content={String(resolvedTarget)} />
      <meta itemProp="unitText" content="aktiva projekt" />
      <span className="sr-only">
        {resolvedTarget} {label}
      </span>
      <span aria-hidden="true" className="inline-flex items-center gap-2">
        <span className="inline-flex items-center justify-center rounded-full bg-primary/10 text-primary px-2.5 py-0.5 tabular-nums">
          {count}
        </span>
        <span>{label}</span>
      </span>
    </div>
  );
}

