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
  /** Sträck knappen till hela bredden och vänsterjustera innehållet. */
  block?: boolean;
} & (
  | ({ to: LinkProps["to"] } & Omit<LinkProps, "to" | "children" | "className">)
  | ({ href: string; to?: never } & React.AnchorHTMLAttributes<HTMLAnchorElement>)
  | ({ to?: never; href?: never } & React.ButtonHTMLAttributes<HTMLButtonElement>)
);

export const CtaPill = React.forwardRef<HTMLElement, Props>(function CtaPill(
  { children, variant = "primary", size = "default", className, leftIcon, block, ...rest },
  ref,
) {
  const s = sizes[size];

  if (variant === "ghost") {
    const content = (
      <span className={cn("inline-flex items-center gap-1.5 font-semibold text-foreground/80 hover:text-foreground whitespace-nowrap", s.text)}>
        {children}
        <span className="inline-flex items-center justify-center h-6 w-6 rounded-md bg-muted text-foreground/70">
          <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </span>
    );
    if ("href" in rest && rest.href) {
      return <a ref={ref as React.Ref<HTMLAnchorElement>} {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)} className={cn("inline-flex", className)}>{content}</a>;
    }
    if (!("to" in rest) || !(rest as { to?: unknown }).to) {
      return (
        <button ref={ref as React.Ref<HTMLButtonElement>} type="button" {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)} className={cn("inline-flex", className)}>
          {content}
        </button>
      );
    }
    return <Link ref={ref as React.Ref<HTMLAnchorElement>} {...(rest as LinkProps)} className={cn("inline-flex", className)}>{content}</Link>;
  }

  const isOutline = variant === "outline";
  const inner = (
    <span
      className={cn(
        "group inline-flex max-w-full items-center rounded-full font-semibold shadow-sm transition-colors",
        block && "w-full",
        isOutline
          ? "bg-transparent text-foreground border-2 border-border hover:bg-muted hover:border-muted-foreground/30"
          : "cta-start bg-primary text-primary-foreground hover:bg-primary/90",
        s.pad,
        s.text,
        s.gap,
      )}
    >
      <span className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full transition-colors",
        isOutline ? "bg-muted text-foreground group-hover:bg-muted-foreground/20" : "bg-primary-foreground/15 group-hover:bg-primary-foreground/25",
        s.circle,
      )}>
        {leftIcon ?? <ArrowRight className={s.icon} />}
      </span>
      <span className="min-w-0 text-left [text-wrap:balance] sm:whitespace-nowrap">{children}</span>
    </span>
  );

  const wrapperCls = cn(
    "inline-flex max-w-full disabled:opacity-50 disabled:pointer-events-none",
    block && "w-full",
    className,
  );


  if ("href" in rest && rest.href) {
    return <a ref={ref as React.Ref<HTMLAnchorElement>} {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)} className={wrapperCls}>{inner}</a>;
  }
  if (!("to" in rest) || !(rest as { to?: unknown }).to) {
    const btnProps = rest as React.ButtonHTMLAttributes<HTMLButtonElement>;
    return (
      <button ref={ref as React.Ref<HTMLButtonElement>} {...btnProps} type={btnProps.type ?? "button"} className={wrapperCls}>
        {inner}
      </button>
    );
  }
  return <Link ref={ref as React.Ref<HTMLAnchorElement>} {...(rest as LinkProps)} className={wrapperCls}>{inner}</Link>;
});
