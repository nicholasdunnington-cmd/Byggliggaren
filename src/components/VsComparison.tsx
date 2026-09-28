import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import { CtaPill } from "@/components/CtaPill";
import { MarketingCheck } from "@/components/MarketingCheck";
import { ProjectCounter } from "@/components/ProjectCounter";

export type VsRow = {
  feature: string;
  byggliggaren: string | boolean;
  other: string | boolean;
};

function Cell({ value }: { value: string | boolean }) {
  if (value === true) return <span aria-label="Ja"><MarketingCheck className="mt-0" /></span>;
  if (value === false) return <X className="h-4 w-4 text-muted-foreground" aria-label="Nej" />;
  return <span className="text-sm">{value}</span>;
}

export function VsTable({ rows, otherName }: { rows: VsRow[]; otherName: string }) {
  return (
    <>
      <div className="mt-8 overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left">
            <tr>
              <th className="px-4 py-3 font-medium">Funktion</th>
              <th className="px-4 py-3 font-medium text-primary">Byggliggaren</th>
              <th className="px-4 py-3 font-medium">{otherName}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.feature} className="border-t border-border">
                <td className="px-4 py-3 font-medium">{r.feature}</td>
                <td className="px-4 py-3">
                  <Cell value={r.byggliggaren} />
                </td>
                <td className="px-4 py-3">
                  <Cell value={r.other} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Uppgifterna bygger på leverantörernas egen publika information 2026. {otherName} publicerar
        inte alltid fullständig prislista — kontrollera alltid aktuella villkor direkt hos
        leverantören. Byggliggaren är inte kopplat till, eller godkänt av, någon annan leverantör.
      </p>
    </>
  );
}

export function VsCta() {
  return (
    <div className="mt-12 p-6 rounded-lg border border-border bg-card">
      <h2 className="text-xl font-semibold">Testa Byggliggaren själv</h2>
      <p className="mt-2 text-muted-foreground">
        Skapa ditt första projekt på under fem minuter. 299 kr/mån per aktivt projekt (exkl. moms) —
        webb + app ingår, ingen bindningstid.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <CtaPill to="/login" className="activate-pulse">
          Starta ett projekt
        </CtaPill>
        <Link to="/pris" className="text-sm font-medium text-primary hover:underline self-center">
          Se priset →
        </Link>
      </div>
      <div className="mt-3">
        <ProjectCounter />
      </div>
    </div>
  );
}

export function VsFaq({ q, a }: { q: string; a: string }) {
  return (
    <div>
      <h3 className="font-medium">{q}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{a}</p>
    </div>
  );
}
