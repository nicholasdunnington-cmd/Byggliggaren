import type { ReactNode } from "react";

/** Appskalets tunna, dämpat blågrå inforuta för neutrala besked (t.ex. att aktivering sker på webbplatsen). */
export function AppNotice({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-lg border border-info-border bg-info-surface px-3 py-1.5 text-[13px] leading-snug text-info-foreground ${className}`}>
      {title && <span className="font-semibold">{title}. </span>}
      {children}
    </div>
  );
}
