import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { getSiteBrand } from "@/lib/site-brand";
import { InstallAppButton } from "@/components/InstallAppButton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type NavItem = {
  to?: "/funktion" | "/pris" | "/jamfor" | "/blogg" | "/personalliggare-app" | "/behover-jag-personalliggare";
  label: string;
  /** Öppnar installationsinstruktionerna direkt i stället för att länka. */
  install?: boolean;
};

/** Tre streck-meny som samlar sidlänkar (Funktion, Pris, Blogg …). */
export function NavMenu({ items, polished = false }: { items: NavItem[]; polished?: boolean }) {
  const [open, setOpen] = useState(false);
  const [brand] = useState(() => getSiteBrand());
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const theme = brand === "personalloggen" ? "theme-loggen" : brand === "pizza" ? "theme-pizza" : "";
  return (
    <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        asChild
        aria-label="Meny"
      >
        <Button variant="ghost" size="icon" className={`${polished ? "restaurant-menu-trigger " : ""}h-10 w-10`} aria-label="Meny">{open ? <X /> : <Menu />}</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={12} collisionPadding={16} className={`${theme} restaurant-nav-menu w-72 max-w-[calc(100vw-32px)] rounded-lg p-2`}>
        {items.map((it) =>
          it.install ? (
            <DropdownMenuItem key={it.label} asChild>
              <InstallAppButton
                unstyled
                label={it.label}
                className="restaurant-nav-item flex w-full cursor-pointer items-center text-base px-3 py-4 rounded-md gap-3"
              />
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem key={it.to} asChild>
              <Link to={it.to!} aria-current={pathname === it.to ? "page" : undefined} className="restaurant-nav-item cursor-pointer text-base px-3 py-4 rounded-md gap-3">
                {it.label}
                <ArrowUpRight className="ml-auto text-muted-foreground" />
              </Link>
            </DropdownMenuItem>
          ),
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
