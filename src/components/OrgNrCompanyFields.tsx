import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { lookupCompanyByOrgNr } from "@/lib/company-registry.functions";
import { companyNameFromLookup, toPeOrgNr } from "@/lib/company-registry";

type Props = {
  orgFieldName?: string;
  nameFieldName?: string;
  orgLabel?: string;
  nameLabel: string;
  nameRequired?: boolean;
  defaultOrgNr?: string;
  defaultName?: string;
  labelClassName?: string;
  inputClassName?: string;
  wrapperClassName?: string;
  orgHint?: string;
  hideHelp?: boolean;
  replaceSavedNameOnOrgEdit?: boolean;
};

/**
 * Org.nr first, then the company name. A valid Swedish org.nr typed by the user fetches the registered name from
 * SCB:s företagsregister; the name stays freely editable and prefilled values are never looked up on mount.
 */
export function OrgNrCompanyFields({
  orgFieldName = "org_nr", nameFieldName = "name", orgLabel = "Org.nummer", nameLabel, nameRequired,
  defaultOrgNr = "", defaultName = "", labelClassName, inputClassName, wrapperClassName = "space-y-1.5",
  hideHelp = false, replaceSavedNameOnOrgEdit = false,
  orgHint = "Org.nummer och företagsnamn krävs av Skatteverket i personalliggaren – kan kompletteras senare.",
}: Props) {
  const lookup = useServerFn(lookupCompanyByOrgNr);
  const [orgNr, setOrgNr] = useState(defaultOrgNr);
  const [name, setName] = useState(defaultName);
  const [touched, setTouched] = useState(false);
  const [state, setState] = useState<{ status: "idle" | "loading" | "found" | "not_found" | "error"; name?: string; warnings?: string[] }>({ status: "idle" });
  const autoFilled = useRef<string | null>(null);
  const manuallyEdited = useRef(false);
  const seq = useRef(0);

  useEffect(() => {
    if (!touched) return;
    const my = ++seq.current;
    const pe = toPeOrgNr(orgNr);
    if (!pe) { setState({ status: "idle" }); return; }
    setState({ status: "loading" });
    const t = setTimeout(async () => {
      try {
        const r = await lookup({ data: { orgNr } });
        if (my !== seq.current) return;
        if (r.status === "found" && r.name) {
          const registeredName = r.name;
          setState({ status: "found", name: r.name, warnings: r.warnings });
          setName((cur) => {
            const next = companyNameFromLookup({ currentName: cur, registeredName, autoFilledName: autoFilled.current, replaceSavedName: replaceSavedNameOnOrgEdit, manuallyEdited: manuallyEdited.current });
            if (next === registeredName) autoFilled.current = registeredName;
            return next;
          });
        } else setState({ status: r.status === "not_found" ? "not_found" : r.status === "error" ? "error" : "idle" });
      } catch {
        if (my === seq.current) setState({ status: "error" });
      }
    }, 450);
    return () => { clearTimeout(t); ++seq.current; };
  }, [orgNr, touched, lookup, replaceSavedNameOnOrgEdit]);

  const suggestion = state.status === "found" ? state.name : undefined;
  const orgId = `${orgFieldName}-orgnr`;
  const nameId = `${nameFieldName}-company-name`;

  return (
    <>
      <div className={wrapperClassName}>
        <Label htmlFor={orgId} className={labelClassName}>{orgLabel}</Label>
        <Input
          id={orgId}
          name={orgFieldName}
          value={orgNr}
          inputMode="numeric"
          autoComplete="off"
          placeholder="XXXXXX-XXXX"
          className={inputClassName}
          onChange={(e) => { ++seq.current; manuallyEdited.current = false; setOrgNr(e.target.value); setTouched(true); }}
        />
        {!hideHelp && state.status === "idle" ? <p className="text-[11px] text-muted-foreground">{orgHint}</p> : null}
        {state.status === "loading" && <p className="text-[11px] text-muted-foreground">Hämtar företagsnamn…</p>}
        {state.status === "not_found" && <p className="text-[11px] text-muted-foreground">Hittades inte i företagsregistret – skriv in namnet själv.</p>}
        {state.status === "error" && <p className="text-[11px] text-muted-foreground">Kunde inte hämta namnet just nu – skriv in det själv.</p>}
      </div>
      <div className={wrapperClassName}>
        <Label htmlFor={nameId} className={labelClassName}>{nameLabel}{nameRequired ? " *" : ""}</Label>
        <Input
          id={nameId}
          name={nameFieldName}
          value={name}
          required={nameRequired}
          className={inputClassName}
          onChange={(e) => { manuallyEdited.current = true; setName(e.target.value); }}
        />
        {!hideHelp && suggestion && name === suggestion && (
          <p className="text-[11px] text-muted-foreground">Hämtat från SCB:s företagsregister – du kan ändra namnet.</p>
        )}
        {suggestion && name !== suggestion && (
          <p className="text-[11px] text-muted-foreground">
            Förslag: {suggestion}{" "}
            <Button type="button" variant="link" className="h-auto p-0 text-[11px]" onClick={() => { manuallyEdited.current = false; autoFilled.current = suggestion; setName(suggestion); }}>
              Använd
            </Button>
          </p>
        )}
        {state.status === "found" && state.warnings && state.warnings.length > 0 && (
          <p className="text-[11px] text-destructive">Obs! Enligt företagsregistret: {state.warnings.join(" · ")}</p>
        )}
      </div>
    </>
  );
}
