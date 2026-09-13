export function AppLoadingMark({ label = "Laddar…" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col items-center justify-center gap-3">
      <img
        src="/apple-touch-icon.png"
        alt=""
        width={72}
        height={72}
        className="h-[72px] w-[72px] animate-pulse rounded-[16px] object-contain shadow-sm"
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}