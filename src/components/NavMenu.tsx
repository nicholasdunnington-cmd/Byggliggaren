import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X, ArrowUpRight, BookOpen, Layers, Tag, Scale } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type NavItem = { to: "/funktion" | "/pris" | "/jamfor" | "/blogg"; label: string };

/** Tre streck-meny som samlar sidlänkar (Funktion, Pris, Blogg …). */
export function NavMenu({ items, polished = false }: { items: NavItem[]; polished?: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const icons = { "/funktion": Layers, "/pris": Tag, "/blogg": BookOpen, "/jamfor": Scale };
  return (
    <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        asChild={polished}
        aria-label="Meny"
        className={polished ? undefined : "inline-flex h-9 w-9 items-center justify-center rounded-md hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"}
      >
        {polished ? <Button variant="ghost" size="icon" className="restaurant-menu-trigger h-10 w-10" aria-label="Meny">{open ? <X /> : <Menu />}</Button> : <Menu className="h-6 w-6" />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={12} collisionPadding={16} className={polished ? "theme-loggen restaurant-nav-menu w-72 max-w-[calc(100vw-32px)] rounded-lg p-2" : "min-w-[180px]"}>
        {items.map((it) => {
          const Icon = icons[it.to];
          return (
          <DropdownMenuItem key={it.to} asChild>
            <Link to={it.to} aria-current={pathname === it.to ? "page" : undefined} className={polished ? "restaurant-nav-item cursor-pointer text-base px-3 py-4 rounded-md gap-3" : "cursor-pointer text-base py-2"}>
              {polished && <Icon className="text-primary" />}{it.label}
              {polished && <ArrowUpRight className="ml-auto text-muted-foreground" />}
            </Link>
          </DropdownMenuItem>
        ); })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
