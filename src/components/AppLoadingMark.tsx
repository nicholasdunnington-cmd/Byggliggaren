export function AppLoadingMark({ label = "Laddar…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border bg-card px-5 py-4 shadow-sm"
    >
      <img
        src="/apple-touch-icon.png"
        alt=""
        width={72}
        height={72}
        className="h-[72px] w-[72px] rounded-[16px] object-contain"
      />
      {/* Diskret snurrande ring: en färgad kvart-båge (primary) mot en
          neutral bana. Färgerna hämtas från sitens design­token­er så att
          indikatorn känns ihop med resten av varumärket. */}
      <svg
        width={30}
        height={30}
        viewBox="0 0 40 40"
        className="animate-spin text-primary"
        aria-hidden
      >
        <circle
          cx="20"
          cy="20"
          r="16"
          fill="none"
          stroke="var(--color-border)"
          strokeWidth="4"
        />
        <circle
          cx="20"
          cy="20"
          r="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="28 100"
          strokeDashoffset="2"
        />
      </svg>
      <span className="sr-only">{label}</span>
    </div>
  );
}
