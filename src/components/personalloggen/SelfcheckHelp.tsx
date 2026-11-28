import { CircleHelp } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { selfcheckHelp } from "@/lib/selfcheck";

/** Litet diskret frågetecken med krav och råd för en kontrollpunkt. */
export function SelfcheckHelp({ helpKey, name }: { helpKey: string | null; name: string }) {
  const help = selfcheckHelp(helpKey);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Krav och råd: ${name}`}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          <CircleHelp className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 space-y-2 p-3 text-sm">
        <p className="font-semibold">{help.title}</p>
        <p><span className="font-medium">Krav: </span><span className="text-muted-foreground">{help.krav}</span></p>
        <p><span className="font-medium">Råd: </span><span className="text-muted-foreground">{help.rad}</span></p>
        <p className="text-xs text-muted-foreground">Riktvärden. Märkningen på varan och er egen bedömning gäller alltid.</p>
      </PopoverContent>
    </Popover>
  );
}
