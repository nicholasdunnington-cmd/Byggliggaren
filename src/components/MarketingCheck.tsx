import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

type MarketingCheckProps = {
  size?: "sm" | "md";
  className?: string;
};

/** Standardbock för fördels- och innehållslistor på publika sidor. */
export function MarketingCheck({ size = "sm", className }: MarketingCheckProps) {
  return (
    <span
      className={cn(
        "mt-0.5 inline-grid shrink-0 place-items-center rounded-full bg-brand-accent text-brand-accent-foreground",
        size === "md" ? "h-6 w-6" : "h-5 w-5",
        className,
      )}
      aria-hidden="true"
    >
      <Check className={size === "md" ? "h-4 w-4" : "h-3 w-3"} strokeWidth={3} />
    </span>
  );
}