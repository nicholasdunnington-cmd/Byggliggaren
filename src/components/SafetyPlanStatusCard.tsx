import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import { showAddonTrialOffer } from "@/lib/addon-trial";
import { APP_WEB_MANAGED_TEXT, useAppMode } from "@/lib/app-mode";
import { projectSafetyPlanOverview } from "@/lib/safety-plan.functions";

export function SafetyPlanStatusCard({ projectId, projectActive }: { projectId: string; projectActive: boolean }) {
  const nativeApp = useAppMode().native;
  const load = useServerFn(projectSafetyPlanOverview);
  const { data } = useQuery({ queryKey: ["safety-plan", projectId, 0], queryFn: () => load({ data: { projectId, page: 0 } }), retry: false });
  if (!data) return null;
  const ready = data.required && !!data.version;
  const text = !data.addonActive && nativeApp
    ? `Ingår i tillägget Arbetsmiljö & Entreprenaddagbok. ${APP_WEB_MANAGED_TEXT}`
    : !data.addonActive
    ? `Ingår i tillägget Arbetsmiljö & Entreprenaddagbok (229 kr/mån exkl. moms utöver projektets abonnemang${showAddonTrialOffer({ projectActive, addonActive: false }) ? ", gratis i 14 dagar första gången" : ""}). Personalen godkänner då planen i mobilen vid incheckning, i samma QR-kod.`
    : !data.version
      ? "Ladda upp arbetsmiljöplanen så kan du kräva att alla godkänner den före incheckning."
      : !data.required
        ? "Planen är uppladdad. Slå på kravet så godkänner varje person planen före första incheckningen."
        : `Krav på godkännande är på · ${data.count} ${data.count === 1 ? "godkännande" : "godkännanden"} registrerade`;
  const Icon = ready ? ShieldCheck : ShieldAlert;
  return (
    <section className="flex items-start gap-3 border-b border-border pb-5" aria-label="Arbetsmiljöplan">
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${ready ? "text-success" : "text-warning"}`} />
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-semibold">Arbetsmiljöplan</h2>
        <p className="mt-1 text-sm text-muted-foreground">{text}</p>
        <Link to="/projects/$id/dokument" params={{ id: projectId }} className="mt-2 inline-block text-sm font-medium underline underline-offset-2">{ready ? "Se vilka som godkänt" : !data.addonActive ? "Läs mer om tillägget" : "Kom igång med arbetsmiljöplanen"}</Link>
      </div>
    </section>
  );
}
