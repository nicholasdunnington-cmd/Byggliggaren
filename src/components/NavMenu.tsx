import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type NavItem = { to: "/funktion" | "/pris" | "/jamfor" | "/blogg"; label: string };

/** Tre streck-meny som samlar sidlänkar (Funktion, Pris, Blogg …). */
export function NavMenu({ items }: { items: NavItem[] }) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger
        aria-label="Meny"
        className="inline-flex h-9 w-9 items-center justify-center rounded-md hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Menu className="h-6 w-6" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[180px]">
        {items.map((it) => (
          <DropdownMenuItem key={it.to} asChild>
            <Link to={it.to} className="cursor-pointer text-base py-2">
              {it.label}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
