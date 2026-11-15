import { QrCode, ScanLine, AlertTriangle, CalendarDays, Clock, FileSpreadsheet, ShieldCheck, Languages, Check, Minus, ArrowUp } from "lucide-react";
import { SkatteverketSource } from "@/components/SkatteverketSource";

const FEATURES = [
  { icon: QrCode, title: "Incheckning med QR-kod", text: "Personalen stämplar med sin mobil eller på en gemensam iPad i lokalen." },
  { icon: ScanLine, title: "Skanna ID-kortet", text: "Nya medarbetare läggs till på sekunder – namn och personnummer fylls i från ID-kortet." },
  { icon: AlertTriangle, title: "Varning för saknade uppgifter", text: "Ni ser direkt om ett personnummer eller annan obligatorisk uppgift saknas." },
  { icon: CalendarDays, title: "Schema i mobilen", text: "Planera veckans pass – personalen ser sitt schema direkt i telefonen." },
  { icon: Clock, title: "OB och avvikelser", text: "Kvällar och helger räknas som OB, och ni ser vem som stämplat utanför schemat." },
  { icon: FileSpreadsheet, title: "Löneunderlag till byrån", text: "Exportera timmar, OB och personalmåltider per anställd varje månad." },
  { icon: ShieldCheck, title: "Redo för kontrollbesök", text: "Visa personalliggaren direkt i mobilen när Skatteverket kommer." },
  { icon: Languages, title: "22 språk", text: "Alla i personalen kan stämpla på sitt eget språk." },
];

const COMPARE: [string, boolean][] = [
  ["Registrering när passet börjar och slutar", true],
  ["Exporteras direkt vid kontrollbesök", false],
  ["Inga oläsliga eller saknade rader", false],
  ["Varning om personnummer saknas", false],
  ["Schema, OB och löneunderlag", false],
  ["Ändringar loggas automatiskt", false],
];

const REQUIREMENTS = [
  "Restauranger, caféer och barer omfattas normalt av kravet på personalliggare.",
  "Varje person som arbetar ska registreras med namn och personnummer – även ägare, inhoppare och oavlönade.",
  "Tiden när arbetspasset börjar och slutar ska föras in direkt, inte i efterhand.",
  "Personalliggaren ska finnas tillgänglig i lokalen och kunna visas när Skatteverket gör ett oanmält kontrollbesök.",
  "Uppgifterna ska sparas i två år efter utgången av det kalenderår de avser.",
];

export function StartBenefits() {
  return (
    <div className="mt-10 space-y-10">
      <section aria-labelledby="start-features">
        <h2 id="start-features" className="text-xl font-bold tracking-tight">Det här får ni med Restaurangboken</h2>
        <ul className="mt-4 grid gap-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-start gap-3 rounded-xl border border-border bg-card p-3.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="text-sm">
                <span className="block font-semibold text-foreground">{title}</span>
                <span className="text-muted-foreground">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="start-krav" className="rounded-xl border border-primary/30 bg-primary/5 p-4">
        <h2 id="start-krav" className="text-xl font-bold tracking-tight">Skatteverkets krav i korthet</h2>
        <ul className="mt-3 space-y-2.5 text-sm">
          {REQUIREMENTS.map((r) => (
            <li key={r} className="flex items-start gap-2.5">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
              <span>{r}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm">
          Saknas personalliggare eller är den bristfällig kan Skatteverket ta ut en <span className="font-semibold">kontrollavgift på 12 500 kr</span>, plus 2 500 kr för varje person som inte är registrerad.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">Det finns undantag. Restaurangboken möter Skatteverkets krav på en elektronisk personalliggare; verksamheten ansvarar för att uppgifterna förs korrekt.</p>
        <SkatteverketSource topic="restaurant" />
      </section>

      <section aria-labelledby="start-compare">
        <h2 id="start-compare" className="text-xl font-bold tracking-tight">Papperslista eller Restaurangboken?</h2>
        <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-3 py-2.5 text-left font-medium">Funktion</th>
                <th scope="col" className="w-16 px-2 py-2.5 text-center font-medium">Papper</th>
                <th scope="col" className="w-24 px-2 py-2.5 text-center font-semibold text-primary">Restaurang&shy;boken</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map(([label, paper]) => (
                <tr key={label} className="border-t border-border">
                  <th scope="row" className="px-3 py-2.5 text-left font-normal">{label}</th>
                  <td className="px-2 py-2.5 text-center">
                    {paper ? <Check className="mx-auto h-4 w-4 text-muted-foreground" aria-label="Ja" /> : <Minus className="mx-auto h-4 w-4 text-muted-foreground/60" aria-label="Nej" />}
                  </td>
                  <td className="bg-primary/5 px-2 py-2.5 text-center">
                    <Check className="mx-auto h-5 w-5 text-primary" aria-label="Ja" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl bg-primary p-5 text-primary-foreground text-center">
        <h2 className="text-lg font-bold">Testa gratis i 30 dagar</h2>
        <p className="mt-1 text-sm opacity-90">Inga kortuppgifter och ingen bindningstid. Det tar under en minut att komma igång.</p>
        <a href="#kom-igang" className="mt-4 inline-flex items-center gap-2 rounded-full bg-background px-5 py-2.5 text-sm font-semibold text-foreground">
          Kom igång nu <ArrowUp className="h-4 w-4" aria-hidden />
        </a>
      </section>
    </div>
  );
}
