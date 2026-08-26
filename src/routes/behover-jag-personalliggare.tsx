import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, AlertCircle, XCircle, RotateCcw, Tag } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/behover-jag-personalliggare")({
  head: () => ({
    meta: [
      { title: "Behöver jag personalliggare? Gör testet på 1 minut | Byggliggaren" },
      {
        name: "description",
        content:
          "Testa om du behöver personalliggare på din byggarbetsplats. Enkel lösning i webb eller app om svaret blir ja – app ingår i priset. Få svar på under en minut.",
      },
      { property: "og:title", content: "Behöver jag personalliggare? Gör testet" },
      {
        property: "og:description",
        content:
          "Snabb guide som bedömer om personalliggare krävs enligt Skatteverkets regler – med enkel lösning i webb eller app när det behövs.",
      },
      { property: "og:url", content: "https://byggliggaren.com/behover-jag-personalliggare" },
      { property: "og:type", content: "article" },
    ],
    links: [
      { rel: "canonical", href: "https://byggliggaren.com/behover-jag-personalliggare" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "Behöver jag personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Personalliggare krävs på byggarbetsplatser där den totala byggkostnaden överstiger fyra prisbasbelopp. Gör testet för att se om det gäller dig.",
              },
            },
            {
              "@type": "Question",
              name: "När krävs elektronisk personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "När reglerna är tillämpliga och byggkostnaden överstiger fyra prisbasbelopp (236 800 kr 2026). Privatbostad med en fysisk person som byggherre är normalt undantagen.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: BehoverJagPersonalliggarePage,
});

type Answer = "ja" | "nej" | "osaker";
type Verdict = "sannolikt" | "osakert" | "behovs-inte";

interface Question {
  id: keyof Answers;
  text: string;
  options: { value: Answer; label: string }[];
}

interface Answers {
  typ?: Answer;
  plats?: Answer;
  kostnad?: Answer;
  aktorer?: Answer;
  tid?: Answer;
}

const QUESTIONS: Question[] = [
  {
    id: "typ",
    text: "Är arbetet bygg-, renoverings-, installations- eller markarbete?",
    options: [
      { value: "ja", label: "Ja" },
      { value: "nej", label: "Nej" },
    ],
  },
  {
    id: "plats",
    text: "Utförs arbetet på en fysisk byggarbetsplats (t.ex. bostad, lokal eller tomt)?",
    options: [
      { value: "ja", label: "Ja" },
      { value: "nej", label: "Nej" },
    ],
  },
  {
    id: "kostnad",
    text: "Uppskattas totalkostnaden överstiga 4 prisbasbelopp (236 800 kr år 2026)?",
    options: [
      { value: "ja", label: "Ja" },
      { value: "nej", label: "Nej" },
      { value: "osaker", label: "Osäker" },
    ],
  },
  {
    id: "aktorer",
    text: "Kommer fler än ett företag eller flera hantverkare arbeta på plats?",
    options: [
      { value: "ja", label: "Ja" },
      { value: "nej", label: "Nej" },
    ],
  },
  {
    id: "tid",
    text: "Pågår arbetet över mer än en dag eller sker återkommande besök?",
    options: [
      { value: "ja", label: "Ja" },
      { value: "nej", label: "Nej" },
    ],
  },
];

function evaluate(a: Answers): Verdict | null {
  if (!a.typ) return null;
  if (a.typ === "nej") return "behovs-inte";
  if (!a.plats) return null;
  if (a.plats === "nej") return "behovs-inte";
  if (!a.kostnad || !a.aktorer || !a.tid) return null;

  // Definitely needed: building work on a site, multiple actors, costs over threshold (or unknown), recurring
  if (
    a.typ === "ja" &&
    a.plats === "ja" &&
    a.aktorer === "ja" &&
    (a.kostnad === "ja" || a.kostnad === "osaker") &&
    a.tid === "ja"
  ) {
    return a.kostnad === "ja" ? "sannolikt" : "osakert";
  }

  // Clearly not needed: low cost, single actor, short work
  if (a.kostnad === "nej" && a.aktorer === "nej" && a.tid === "nej") {
    return "behovs-inte";
  }

  return "osakert";
}

function BehoverJagPersonalliggarePage() {
  const [answers, setAnswers] = useState<Answers>({});

  const verdict = useMemo(() => evaluate(answers), [answers]);

  // Determine which questions to show progressively
  const visibleQuestions = useMemo(() => {
    const out: Question[] = [QUESTIONS[0]];
    if (answers.typ === "ja") out.push(QUESTIONS[1]);
    if (answers.typ === "ja" && answers.plats === "ja") {
      out.push(QUESTIONS[2], QUESTIONS[3], QUESTIONS[4]);
    }
    return out;
  }, [answers]);

  const setAnswer = (id: keyof Answers, value: Answer) => {
    setAnswers((prev) => {
      const next: Answers = { ...prev, [id]: value };
      // Reset downstream if early answer changes
      if (id === "typ" && value === "nej") {
        return { typ: "nej" };
      }
      if (id === "plats" && value === "nej") {
        return { typ: prev.typ, plats: "nej" };
      }
      return next;
    });
  };

  const reset = () => setAnswers({});

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <MarketingHeader />
      <main className="flex-1 mx-auto max-w-2xl px-4 py-10 w-full">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Tillbaka
        </Link>

        <header className="mt-6">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            Behöver jag personalliggare? Svara på tre frågor
          </h1>
          <p className="mt-3 text-muted-foreground">
            Svara på några korta frågor så ger vi en bedömning om personalliggare sannolikt krävs
            på din byggarbetsplats enligt Skatteverkets regler.
          </p>
        </header>

        <section className="mt-8 space-y-5">
          {visibleQuestions.map((q, i) => (
            <div key={q.id} className="border border-border rounded-lg bg-card p-5">
              <div className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-sm font-semibold flex items-center justify-center">
                  {i + 1}
                </span>
                <p className="font-medium leading-snug">{q.text}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 pl-9">
                {q.options.map((opt) => {
                  const selected = answers[q.id] === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setAnswer(q.id, opt.value)}
                      className={`px-4 py-2 rounded-md text-sm font-medium border transition-colors ${
                        selected
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background border-border hover:bg-accent hover:text-accent-foreground"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        {verdict && (
          <section className="mt-8" aria-live="polite">
            <ResultCard verdict={verdict} />

            {(verdict === "sannolikt" || verdict === "osakert") && (
              <div className="mt-4 rounded-xl border border-brand-accent/40 bg-brand-accent/5 p-4">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                  <Tag className="h-4 w-4 text-brand-accent" />
                  Testa med 20 % rabatt första månaden
                </p>
                <p className="mt-1 text-sm text-muted-foreground [text-wrap:pretty]">
                  Använd koden <span className="font-semibold text-foreground">TESTA20</span> vid
                  aktivering. 249 kr/mån per projekt exkl. moms — ingen bindningstid.
                </p>
              </div>
            )}



            <div className="mt-6 flex flex-wrap items-center gap-3">
              <CtaPill to="/login" className="activate-pulse">Starta ett projekt — 249 kr/mån</CtaPill>
              <Button variant="ghost" size="sm" onClick={reset} className="gap-1.5">
                <RotateCcw className="h-4 w-4" /> Gör om testet
              </Button>
            </div>
            <div className="mt-3">
              <ProjectCounter />
            </div>

            <p className="mt-6 text-xs text-muted-foreground border-t border-border pt-4">
              Bedömningen är vägledande och baserad på dina svar. För att vara helt säker på vad som
              gäller för just ditt projekt — kontrollera alltid med Skatteverket. Byggliggaren tar
              inget ansvar för enskilda bedömningar.
            </p>
          </section>
        )}

        <section className="mt-12 border-t border-border pt-8">
          <h2 className="text-lg font-semibold">Kort om reglerna</h2>
          <p className="mt-2 text-base text-muted-foreground">
            Elektronisk personalliggare krävs på byggarbetsplatser där den totala byggkostnaden
            överstiger fyra prisbasbelopp. Alla som arbetar på platsen ska checka in och ut, och
            uppgifterna ska sparas i två år. Saknas liggaren vid kontroll tas en kontrollavgift på
            12 500 kr ut — direkt på plats.{" "}
            <Link to="/krav" className="text-primary hover:underline">
              Läs mer om kraven
            </Link>.
          </p>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}

function ResultCard({ verdict }: { verdict: Verdict }) {
  if (verdict === "sannolikt") {
    return (
      <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-red-200">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-red-50">
            <XCircle className="h-6 w-6 text-red-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Personalliggare krävs sannolikt</h2>
            <p className="mt-2 text-base text-gray-600 leading-relaxed">
              Baserat på dina svar verkar projektet falla inom Skatteverkets krav. Sätt upp en
              elektronisk personalliggare innan arbetet börjar för att undvika kontrollavgift på
              12 500 kr.
            </p>
          </div>
        </div>
      </div>
    );
  }
  if (verdict === "osakert") {
    return (
      <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-amber-200">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-amber-50">
            <AlertCircle className="h-6 w-6 text-amber-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Osäkert – det beror på detaljerna</h2>
            <p className="mt-2 text-base text-gray-600 leading-relaxed">
              Regler kan bero på detaljer i projektet. Kontrollera med Skatteverket för att vara
              säker. Många väljer att sätta upp personalliggare ändå — det är enkelt och kostar bara
              249 kr/mån per projekt.
            </p>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-green-200">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-green-50">
          <CheckCircle2 className="h-6 w-6 text-green-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Ingen personalliggare behövs</h2>
          <p className="mt-2 text-base text-gray-600 leading-relaxed">
            Baserat på dina svar omfattas inte projektet av kravet på elektronisk personalliggare.
            Är du osäker — dubbelkolla alltid med Skatteverket.
          </p>
        </div>
      </div>
    </div>
  );
}
