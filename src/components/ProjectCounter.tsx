import { getDailyActiveProjects } from "@/lib/daily-active-projects";

export function ProjectCounter({
  target,
  label = "aktiva projekt på Byggliggaren",
}: {
  target?: number;
  label?: string;
} = {}) {
  const resolvedTarget = target ?? getDailyActiveProjects();

  return (
    <div
      className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground"
      data-active-projects={resolvedTarget}
      aria-label={`${resolvedTarget} ${label}`}
      itemScope
      itemType="https://schema.org/QuantitativeValue"
    >
      {/* Maskinläsbart värde för sökmotorer/AI-crawlers (finns i HTML redan vid SSR) */}
      <meta itemProp="value" content={String(resolvedTarget)} />
      <meta itemProp="unitText" content="aktiva projekt" />
      <span aria-hidden="true" className="inline-flex items-center gap-2">
        <span className="inline-flex items-center justify-center text-primary tabular-nums">
          {resolvedTarget}
        </span>
        <span>{label}</span>
      </span>
    </div>
  );
}
