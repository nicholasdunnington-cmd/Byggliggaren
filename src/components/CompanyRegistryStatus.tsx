import { Check, CircleHelp, LoaderCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { registrySummary, type RegistryCheck } from "@/lib/company-registry";

type Props = { companyName: string; check: RegistryCheck | undefined; checking: boolean };

export function CompanyRegistryStatus({ companyName, check, checking }: Props) {
  const pending = !check && checking;
  const summary = registrySummary(check ?? (pending ? null : { status: "error", warnings: [] }));
  const clear = check?.status === "clear";
  const warning = check?.status === "warning" || check?.status === "not_found";
  const Icon = pending ? LoaderCircle : clear ? Check : warning ? X : CircleHelp;
  const tone = clear ? "text-success" : warning ? "text-destructive" : "text-muted-foreground";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className={`h-7 w-7 shrink-0 ${tone}`} aria-label={`Företagsstatus för ${companyName}: ${summary.text}`} title={summary.text}>
          <Icon className={`h-4 w-4 ${pending ? "animate-spin motion-reduce:animate-none" : ""}`} strokeWidth={clear || warning ? 3 : 2} aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="max-w-[calc(100vw-2rem)] space-y-2 text-xs" align="start">
        <p className="font-semibold break-words">{companyName}</p>
        <p className={warning ? "text-destructive" : "text-foreground"}>{summary.text}</p>
        {check?.registered_name && check.registered_name !== companyName && <p className="break-words text-muted-foreground">Registrerat namn: {check.registered_name}</p>}
        {check?.notes?.map((note) => <p key={note} className="text-muted-foreground">{note}</p>)}
        {check && <p className="text-muted-foreground">Kontrollerat {new Date(check.checked_at).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm", day: "numeric", month: "short", year: "numeric" })}</p>}
      </PopoverContent>
    </Popover>
  );
}