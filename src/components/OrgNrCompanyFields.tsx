import { useEffect, useId, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { lookupCompanyByOrgNr, searchCompaniesByName } from "@/lib/company-registry.functions";
import { companyNameFromLookup, toPeOrgNr, type CompanySuggestion } from "@/lib/company-registry";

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
 * Company name first with SCB suggestions, then org.nr populated after selection. A valid Swedish org.nr fetches the registered name from
 * SCB:s företagsregister; the name stays freely editable and prefilled values are never looked up on mount.
 */
export function OrgNrCompanyFields({
  orgFieldName = "org_nr", nameFieldName = "name", orgLabel = "Org.nummer", nameLabel, nameRequired,
  defaultOrgNr = "", defaultName = "", labelClassName, inputClassName, wrapperClassName = "space-y-1.5",
  hideHelp = false, replaceSavedNameOnOrgEdit = false,
  orgHint = "Org.nummer och företagsnamn krävs av Skatteverket i personalliggaren – kan kompletteras senare.",
}: Props) {
  const lookup = useServerFn(lookupCompanyByOrgNr);
  const search = useServerFn(searchCompaniesByName);
  const listId = useId();
  const [searchName, setSearchName] = useState("");
  const [searchState, setSearchState] = useState<{ status: "idle" | "loading" | "ok" | "error"; companies: CompanySuggestion[] }>({ status: "idle", companies: [] });
  const [showResults, setShowResults] = useState(false);
  const [activeResult, setActiveResult] = useState(-1);
  const searchSeq = useRef(0);
  const [orgNr, setOrgNr] = useState(defaultOrgNr);
  const [name, setName] = useState(defaultName);
  const [touched, setTouched] = useState(false);
  const [state, setState] = useState<{ status: "idle" | "loading" | "found" | "not_found" | "error"; name?: string; warnings?: string[] }>({ status: "idle" });
  const autoFilled = useRef<string | null>(null);
  const manuallyEdited = useRef(false);
  const seq = useRef(0);

  useEffect(() => {
    const my = ++searchSeq.current;
    const query = searchName.trim();
    setActiveResult(-1);
    if (query.length < 2) { setSearchState({ status: "idle", companies: [] }); return; }
    setSearchState({ status: "loading", companies: [] });
    const timer = setTimeout(async () => {
      try {
        const result = await search({ data: { name: query } });
        if (my === searchSeq.current) setSearchState({ status: result.status, companies: result.companies });
      } catch {
        if (my === searchSeq.current) setSearchState({ status: "error", companies: [] });
      }
    }, 650);
    return () => { clearTimeout(timer); ++searchSeq.current; };
  }, [searchName, search]);

  function selectCompany(company: CompanySuggestion) {
    ++seq.current;
    ++searchSeq.current;
    setTouched(false);
    manuallyEdited.current = false;
    autoFilled.current = company.name;
    setName(company.name);
    setOrgNr(company.orgNr);
    setState({ status: "idle" });
    setSearchName("");
    setShowResults(false);
  }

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
        <Label htmlFor={nameId} className={labelClassName}>{nameLabel}{nameRequired ? " *" : ""}</Label>
        <Input
          id={nameId}
          name={nameFieldName}
          value={name}
          required={nameRequired}
          maxLength={100}
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showResults && searchState.companies.length > 0}
          aria-controls={listId}
          aria-activedescendant={showResults && activeResult >= 0 ? `${listId}-${activeResult}` : undefined}
          className={inputClassName}
          onFocus={() => setShowResults(true)}
          onBlur={() => setShowResults(false)}
          onChange={(e) => { ++searchSeq.current; manuallyEdited.current = true; setName(e.target.value); setSearchName(e.target.value); setShowResults(true); }}
          onKeyDown={(e) => {
            if (e.key === "Escape") { setShowResults(false); return; }
            if (!showResults || !searchState.companies.length) return;
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setActiveResult((current) => e.key === "ArrowDown" ? Math.min(current + 1, searchState.companies.length - 1) : Math.max(current - 1, 0));
            } else if (e.key === "Enter" && activeResult >= 0) {
              const company = searchState.companies[activeResult];
              if (company) { e.preventDefault(); selectCompany(company); }
            }
          }}
        />
        {showResults && searchState.status === "loading" && <p role="status" className="text-[11px] text-muted-foreground">Söker företag…</p>}
        {showResults && searchState.status === "error" && <p role="status" className="text-[11px] text-muted-foreground">Kunde inte söka just nu – du kan fylla i uppgifterna själv.</p>}
        {showResults && searchState.status === "ok" && !searchState.companies.length && <p role="status" className="text-[11px] text-muted-foreground">Inga företag hittades – du kan fylla i uppgifterna själv.</p>}
        {showResults && searchState.companies.length > 0 && (
          <div id={listId} role="listbox" aria-label="Företagsförslag" className="max-h-60 overflow-y-auto rounded-md border border-border bg-popover p-1 text-popover-foreground">
            {searchState.companies.map((company, index) => (
              <Button key={company.orgNr} id={`${listId}-${index}`} type="button" role="option" aria-selected={index === activeResult}
                variant={index === activeResult ? "secondary" : "ghost"}
                className="h-auto w-full justify-start whitespace-normal px-2 py-2 text-left text-sm"
                onMouseDown={(event) => event.preventDefault()} onClick={() => selectCompany(company)}>
                {company.name}{company.city ? `, ${company.city}` : ""} – {company.orgNr}
              </Button>
            ))}
          </div>
        )}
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
          onChange={(e) => { ++seq.current; ++searchSeq.current; setSearchName(""); setShowResults(false); manuallyEdited.current = false; setOrgNr(e.target.value); setTouched(true); }}
        />
        {!hideHelp && state.status === "idle" ? <p className="text-[11px] text-muted-foreground">{orgHint}</p> : null}
        {state.status === "loading" && <p className="text-[11px] text-muted-foreground">Hämtar företagsnamn…</p>}
        {state.status === "not_found" && <p className="text-[11px] text-muted-foreground">Hittades inte i företagsregistret – skriv in namnet själv.</p>}
        {state.status === "error" && <p className="text-[11px] text-muted-foreground">Kunde inte hämta namnet just nu – skriv in det själv.</p>}
      </div>
    </>
  );
}
