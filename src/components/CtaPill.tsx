import * as React from "react";
import { Link, type LinkProps } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "outline" | "ghost";
type Size = "default" | "sm" | "lg";

const sizes: Record<Size, { pad: string; text: string; circle: string; icon: string; gap: string }> = {
  sm: { pad: "pl-1.5 pr-5 py-1.5", text: "text-sm", circle: "h-7 w-7", icon: "h-3.5 w-3.5", gap: "gap-2.5" },
  default: { pad: "pl-2 pr-6 py-2", text: "text-base", circle: "h-9 w-9", icon: "h-4 w-4", gap: "gap-3" },
  lg: { pad: "pl-2.5 pr-8 py-2.5", text: "text-lg", circle: "h-11 w-11", icon: "h-5 w-5", gap: "gap-4" },
};

type Props = {
  children: React.ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
  leftIcon?: React.ReactNode;
} & (
  | ({ to: LinkProps["to"] } & Omit<LinkProps, "to" | "children" | "className">)
  | { href: string; to?: never }
  | { onClick?: () => void; type?: "button" | "submit"; disabled?: boolean; to?: never; href?: never }
);

export function CtaPill({ children, variant = "primary", size = "default", className, leftIcon, ...rest }: Props) {
  const s = sizes[size];

  if (variant === "ghost") {
    const content = (
      <span className={cn("inline-flex items-center gap-1.5 font-semibold text-foreground/80 hover:text-foreground", s.text, className)}>
        {children}
        <span className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-muted text-foreground/70">
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </span>
    );
    if ("href" in rest && rest.href) {
      return <a href={rest.href} className="inline-flex">{content}</a>;
    }
    if ("type" in rest || ("onClick" in rest && rest.onClick)) {
      return <button type={rest.type || "button"} onClick={rest.onClick} disabled={rest.disabled} className="inline-flex">{content}</button>;
    }
    return <Link {...(rest as LinkProps)}>{content}</Link>;
  }

  const isOutline = variant === "outline";
  const inner = (
    <span
      className={cn(
        "group inline-flex items-center rounded-full font-semibold shadow-sm transition-colors",
        isOutline
          ? "bg-transparent text-foreground border-2 border-border hover:bg-muted hover:border-muted-foreground/30"
          : "bg-primary text-primary-foreground hover:bg-primary/90",
        s.pad,
        s.text,
        s.gap,
        className,
      )}
    >
      <span className={cn(
        "inline-flex items-center justify-center rounded-full transition-colors",
        isOutline ? "bg-muted text-foreground group-hover:bg-muted-foreground/20" : "bg-primary-foreground/15 group-hover:bg-primary-foreground/25",
        s.circle,
      )}>
        {leftIcon ?? <ArrowRight className={s.icon} />}
      </span>
      <span>{children}</span>
    </span>
  );

  if ("href" in rest && rest.href) {
    return <a href={rest.href} className="inline-flex">{inner}</a>;
  }
  if ("type" in rest || ("onClick" in rest && rest.onClick)) {
    return (
      <button type={rest.type || "button"} onClick={rest.onClick} disabled={rest.disabled} className="inline-flex">
        {inner}
      </button>
    );
  }
  return <Link {...(rest as LinkProps)}>{inner}</Link>;
}
