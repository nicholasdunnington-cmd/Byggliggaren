import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import fortnoxLogo from "@/assets/fortnox-logo.jpg.asset.json";

export const Route = createFileRoute("/projects/$id/integrationer")({
  component: IntegrationPartnersPage,
});

function IntegrationPartnersPage() {
  const { id } = useParams({ from: "/projects/$id/integrationer" });

  return (
    <div className="max-w-2xl">
      <h2 className="text-lg font-semibold">Integrationspartners</h2>
      <p className="text-sm text-muted-foreground mt-1">
        Välj vilket system du vill koppla projektet till. Du kan bara ha en aktiv koppling per projekt.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <Link
          to="/projects/$id/fortnox"
          params={{ id }}
          className="group border border-border rounded-md p-4 bg-surface hover:border-primary transition-colors flex flex-col gap-3"
        >
          <div className="h-8 flex items-center">
            <img
              src={fortnoxLogo.url}
              alt="Fortnox"
              className="h-7 w-auto bg-white rounded-sm"
              loading="lazy"
            />
          </div>
          <div>
            <div className="font-medium">Fortnox</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Exportera timmar som tidregistrering eller skapa fakturaunderlag direkt i Fortnox.
            </p>
          </div>
          <span className="text-sm font-medium text-primary inline-flex items-center gap-1 mt-auto">
            Öppna Fortnox <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>

        <Link
          to="/projects/$id/bokio"
          params={{ id }}
          className="group border border-border rounded-md p-4 bg-surface hover:border-primary transition-colors flex flex-col gap-3"
        >
          <div className="h-8 flex items-center">
            <span className="text-xl font-semibold tracking-tight">Bokio</span>
          </div>
          <div>
            <div className="font-medium">Bokio</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Skapa fakturautkast eller bokföringsunderlag i Bokio utifrån projektets timmar.
            </p>
          </div>
          <span className="text-sm font-medium text-primary inline-flex items-center gap-1 mt-auto">
            Öppna Bokio <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>

        <Link
          to="/projects/$id/spiris"
          params={{ id }}
          className="group border border-border rounded-md p-4 bg-surface hover:border-primary transition-colors flex flex-col gap-3"
        >
          <div className="h-8 flex items-center">
            <span className="text-xl font-semibold tracking-tight">Spiris</span>
          </div>
          <div>
            <div className="font-medium">Spiris (Visma eEkonomi)</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Skapa fakturautkast i Spiris utifrån projektets arbetade timmar.
            </p>
          </div>
          <span className="text-sm font-medium text-primary inline-flex items-center gap-1 mt-auto">
            Öppna Spiris <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </div>
    </div>
  );
}
