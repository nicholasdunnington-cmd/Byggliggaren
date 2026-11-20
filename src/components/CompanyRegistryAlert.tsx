import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ShieldAlert } from "lucide-react";
import { checkProjectCompanies } from "@/lib/company-registry.functions";

/** Overview notice for companies with remarks in SCB:s företagsregister; also refreshes week-old checks. */
export function CompanyRegistryAlert({ projectId }: { projectId: string }) {
  const check = useServerFn(checkProjectCompanies);
  const { data } = useQuery({
    queryKey: ["company-registry-overview", projectId],
    queryFn: () => check({ data: { projectId } }),
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  const flagged = (data?.checks ?? []).filter((c) => c.status === "warning" || c.status === "not_found");
  if (!flagged.length) return null;
  return (
    <section className="rounded-md border border-destructive/40 bg-destructive/5 p-4 text-sm" aria-live="polite">
      <h2 className="flex items-center gap-2 font-semibold text-destructive">
        <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden />
        {flagged.length === 1 ? "1 företag har en anmärkning i företagsregistret" : `${flagged.length} företag har anmärkningar i företagsregistret`}
      </h2>
      <ul className="mt-2 space-y-1">
        {flagged.map((c) => (
          <li key={c.company_id} className="break-words">
            <span className="font-medium">{c.company_name || "Företag"}</span>
            <span className="text-muted-foreground"> – {c.status === "not_found" ? "org.nr hittades inte i registret" : c.warnings.join(", ")}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">
        Uppgifterna kommer från SCB:s företagsregister, som uppdateras veckovis med uppgifter från Skatteverket och Bolagsverket. Stäm av med företaget innan ni betalar eller fortsätter samarbetet.{" "}
        <Link to="/projects/$id/team" params={{ id: projectId }} className="underline underline-offset-2 hover:text-foreground">Se företagen</Link>
      </p>
    </section>
  );
}
