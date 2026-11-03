import { useState } from "react";
import { Calculator } from "lucide-react";

const BASE_FEE = 12500;
const PER_PERSON = 2500;
const fmt = (n: number) => n.toLocaleString("sv-SE") + " kr";

export function FineCalculator() {
  const [people, setPeople] = useState(5);
  const total = BASE_FEE + people * PER_PERSON;
  return (
    <section className="mt-6 rounded-lg border border-border bg-card p-5" aria-labelledby="fine-calc">
      <h2 id="fine-calc" className="flex items-center gap-2 text-lg font-semibold">
        <Calculator className="h-5 w-5 text-primary" /> Beräkna din avgiftsrisk
      </h2>
      <label htmlFor="people" className="mt-3 block text-sm text-muted-foreground">
        Antal oregistrerade personer på bygget: <span className="font-semibold text-foreground">{people}</span>
      </label>
      <input id="people" type="range" min={1} max={30} value={people} onChange={(e) => setPeople(Number(e.target.value))} className="mt-2 w-full accent-primary" />
      <p className="mt-4 text-sm text-muted-foreground">Möjlig kontrollavgift vid ett kontrollbesök utan liggare:</p>
      <p className="text-3xl font-semibold text-destructive">{fmt(total)}</p>
      <p className="mt-1 text-xs text-muted-foreground">
        {fmt(BASE_FEE)} + {people} × {fmt(PER_PERSON)}. Kan tas ut för både byggherre och entreprenör.
      </p>
      <p className="mt-3 text-sm">Jämför: Byggliggaren kostar 299 kr/mån per projekt, exkl. moms.</p>
    </section>
  );
}

export function QuickRequirementCheck() {
  const [cost, setCost] = useState<"yes" | "no" | null>(null);
  const [builder, setBuilder] = useState<"company" | "private" | null>(null);
  const done = cost !== null && builder !== null;
  const required = cost === "yes" && builder === "company";
  const btn = (active: boolean) =>
    `rounded-lg border px-3 py-2 text-sm transition-colors ${active ? "border-primary bg-primary/10 text-foreground" : "border-border bg-background text-muted-foreground hover:border-primary/50"}`;
  return (
    <section className="mt-6 rounded-lg border border-border bg-card p-5" aria-labelledby="quick-check">
      <h2 id="quick-check" className="text-lg font-semibold">Snabbkoll: gäller kravet mitt bygge?</h2>
      <p className="mt-3 text-sm font-medium">1. Överstiger den totala byggkostnaden 236 800 kr?</p>
      <div className="mt-2 flex gap-2">
        <button type="button" aria-pressed={cost === "yes"} className={btn(cost === "yes")} onClick={() => setCost("yes")}>Ja</button>
        <button type="button" aria-pressed={cost === "no"} className={btn(cost === "no")} onClick={() => setCost("no")}>Nej</button>
      </div>
      <p className="mt-4 text-sm font-medium">2. Vem är byggherre?</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" aria-pressed={builder === "company"} className={btn(builder === "company")} onClick={() => setBuilder("company")}>Företag, BRF eller fastighetsbolag</button>
        <button type="button" aria-pressed={builder === "private"} className={btn(builder === "private")} onClick={() => setBuilder("private")}>Privatperson, eget boende</button>
      </div>
      {done && (
        <div role="status" className={`mt-4 rounded-lg p-3 text-sm ${required ? "bg-destructive/10" : "bg-muted"}`}>
          {required ? (
            <><span className="font-semibold">Kravet gäller troligen.</span> Liggaren ska finnas från första arbetsdagen – kom igång nedan på under en minut.</>
          ) : (
            <><span className="font-semibold">Kravet gäller troligen inte.</span> Kontrollera med Skatteverket om du är osäker, till exempel om kostnaden kan öka.</>
          )}
        </div>
      )}
    </section>
  );
}
