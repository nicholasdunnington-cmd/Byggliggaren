import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { trackEvent } from "@/lib/tracker";
import { ArrowLeft, CheckCircle2, AlertCircle, ShieldCheck, RotateCcw, Tag } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { Button } from "@/components/ui/button";
import { MarketingCheck } from "@/components/MarketingCheck";
import { QuickStartSignup } from "@/components/QuickStartSignup";
import { getSiteBrand } from "@/lib/site-brand";

export const Route = createFileRoute("/behover-jag-personalliggare")({
  head: () => ({
    meta: [
      { title: "Behöver jag personalliggare? Gör testet på 1 minut" },
      {
        name: "description",
        content:
          "Svara på några frågor och få besked direkt: krävs personalliggare (e-liggare) på ditt bygge enligt Skatteverkets regler? Gratis test, svar på under en minut.",
      },
      { property: "og:title", content: "Behöver jag personalliggare? Gör testet på 1 minut" },
      {
        property: "og:description",
        content:
          "Snabb guide som bedömer om e-liggare (elektronisk personalliggare) krävs enligt Skatteverkets regler – med enkel lösning i webb eller app när det behövs.",
      },
      { property: "og:url", content: "https://byggliggaren.com/behover-jag-personalliggare" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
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
              name: "Behöver jag e-liggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "E-liggare (elektronisk personalliggare) krävs på byggarbetsplatser där den totala byggkostnaden överstiger fyra prisbasbelopp. Gör testet för att se om det gäller dig.",
              },
            },
            {
              "@type": "Question",
              name: "Vad är en e-liggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "En e-liggare är en elektronisk personalliggare – ett digitalt system som registrerar vem som befinner sig på en byggarbetsplats, enligt Skatteverkets krav.",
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
            {
              "@type": "Question",
              name: "Måste arkitekter, konsulter och besiktningsmän checka in?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Normalt inte. Enligt Skatteverket räknas arkitektverksamhet och teknisk konsultverksamhet, till exempel besiktning, inte som byggverksamhet. Den som bara utför sådana uppgifter ska inte föras in i personalliggaren. Arbetsledare ska däremot registreras, även vid korta besök.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: BehoverJagPersonalliggarePage,
});

type Answer = "ja" | "nej";
type Verdict = "kravs" | "osakert" | "behovs-inte" | "privat-undantag";

interface Question {
  id: keyof Answers;
  text: string;
  options: { value: Answer; label: string }[];
}

interface Answers {
  privatbyggherre?: Answer;
  typ?: Answer;
  plats?: Answer;
  kostnad?: Answer;
  aktorer?: Answer;
  tid?: Answer;
}

const QUESTIONS: Question[] = [
  {
    id: "privatbyggherre",
    text: "Är byggherren en privatperson som låter utföra byggarbetet för eget privat bruk, till exempel en renovering eller tillbyggnad av den egna bostaden, och inte som en del av näringsverksamhet?",
    options: [
      { value: "ja", label: "Ja" },
      { value: "nej", label: "Nej" },
    ],
  },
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
  if (!a.privatbyggherre) return null;
  if (a.privatbyggherre === "ja") return "privat-undantag";
  if (!a.typ) return null;
  if (a.typ === "nej") return "behovs-inte";
  if (!a.plats) return null;
  if (a.plats === "nej") return "behovs-inte";
  if (!a.kostnad || !a.aktorer || !a.tid) return null;

  // Definitely needed: building work on a site, multiple actors, costs over threshold, recurring
  if (
    a.typ === "ja" &&
    a.plats === "ja" &&
    a.aktorer === "ja" &&
    a.kostnad === "ja" &&
    a.tid === "ja"
  ) {
    return "kravs";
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

  useEffect(() => {
    if (!verdict) return;
    const labels: Record<string, string> = {
      kravs: "Personalliggare krävs",
      osakert: "Osäkert – kan krävas",
      "behovs-inte": "Behövs inte",
      "privat-undantag": "Privatperson – undantag",
    };
    void trackEvent("liggare_test_result", labels[verdict] ?? verdict, { verdict, answers });
  }, [verdict]);

  // Determine which questions to show progressively
  const visibleQuestions = useMemo(() => {
    const out: Question[] = [QUESTIONS[0]];
    if (answers.privatbyggherre === "nej") {
      out.push(QUESTIONS[1]);
    }
    if (answers.typ === "ja") out.push(QUESTIONS[2]);
    if (answers.typ === "ja" && answers.plats === "ja") {
      out.push(QUESTIONS[3], QUESTIONS[4], QUESTIONS[5]);
    }
    return out;
  }, [answers]);

  const setAnswer = (id: keyof Answers, value: Answer) => {
    setAnswers((prev) => {
      const next: Answers = { ...prev, [id]: value };
      // Reset downstream if early answer changes
      if (id === "privatbyggherre") {
        return { privatbyggherre: value };
      }
      if (id === "typ" && value === "nej") {
        return { privatbyggherre: prev.privatbyggherre, typ: "nej" };
      }
      if (id === "plats" && value === "nej") {
        return { privatbyggherre: prev.privatbyggherre, typ: prev.typ, plats: "nej" };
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
            Behöver jag e-liggare? Gör vårt snabbtest
          </h1>
          <p className="mt-3 text-muted-foreground">
            Svara på några korta frågor så ger vi en bedömning om personalliggare – ofta kallad
            e-liggare eller elektronisk personalliggare – sannolikt krävs på din byggarbetsplats
            enligt Skatteverkets regler.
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
                    <Button
                      key={opt.value}
                      type="button"
                      variant={selected ? "default" : "outline"}
                      onClick={() => setAnswer(q.id, opt.value)}
                      className="min-w-20"
                    >
                      {opt.label}
                    </Button>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        {verdict && (
          <section className="mt-8" aria-live="polite">
            <ResultCard verdict={verdict} />

            {(verdict === "kravs" || verdict === "osakert") && (
              <div className="mt-4 rounded-xl border border-brand-accent/40 bg-brand-accent/5 p-4">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                  <Tag className="h-4 w-4 text-brand-accent" />
                  Testa med 20 % rabatt första månaden
                </p>
                <p className="mt-1 text-sm text-muted-foreground [text-wrap:pretty]">
                  Använd koden <span className="font-semibold text-foreground">TESTA20</span> vid
                  aktivering. 299 kr/mån per projekt exkl. moms — ingen bindningstid.
                </p>
              </div>
            )}



            {verdict === "kravs" && getSiteBrand() === "byggliggaren" && (
              <div className="mt-6 max-w-md">
                <h3 className="text-lg font-semibold">Kom igång med Byggliggaren</h3>
                <QuickStartSignup />
              </div>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {(verdict !== "kravs" || getSiteBrand() !== "byggliggaren") && <CtaPill to="/login" className="activate-pulse">{verdict === "kravs" ? "Kom igång med Byggliggaren" : "Starta ett projekt — 299 kr/mån"}</CtaPill>}
              <Button variant="ghost" size="sm" onClick={reset} className="gap-1.5">
                <RotateCcw className="h-4 w-4" /> Gör om testet
              </Button>
            </div>
            <div className="mt-3">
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
            överstiger fyra prisbasbelopp. Alla som är verksamma i byggarbetet på platsen ska checka in
            och ut, och uppgifterna ska sparas i två år. Saknas liggaren vid kontroll tas en kontrollavgift på
            12 500 kr ut — direkt på plats.{" "}
            <Link to="/krav" className="text-primary hover:underline">
              Läs mer om kraven
            </Link>.
          </p>
          <h3 className="mt-6 text-base font-semibold">Måste arkitekter, konsulter och besiktningsmän checka in?</h3>
          <p className="mt-2 text-base text-muted-foreground">
            Normalt inte. Enligt Skatteverket räknas arkitektverksamhet och teknisk konsultverksamhet,
            till exempel besiktning, inte som byggverksamhet. Den som bara utför sådana uppgifter ska
            inte föras in i personalliggaren. Arbetsledare ska däremot registreras, även vid korta besök.
          </p>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}

function ResultCard({ verdict }: { verdict: Verdict }) {
  if (verdict === "kravs") {
    return (
      <div className="overflow-hidden rounded-lg border border-primary/25 bg-card shadow-sm">
        <div className="h-1.5 bg-brand-accent" />
        <div className="p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-brand-accent">Ditt resultat</p>
            <h2 className="mt-1 text-xl font-semibold text-foreground">Du behöver en personalliggare</h2>
             <p className="mt-2 text-base text-muted-foreground leading-relaxed">
               Dina svar tyder på att projektet omfattas av Skatteverkets krav. Med Byggliggaren
               får ni en elektronisk personalliggare som är enkel att komma igång med – direkt i mobilen eller på webben.
             </p>
             <ul className="mt-4 space-y-2 text-sm text-foreground">
               {["Enkel in- och utcheckning med QR-kod", "Se vilka som är på plats i realtid", "Inga kort eller kortläsare behövs"].map((benefit) => (
                 <li key={benefit} className="flex items-start gap-2"><MarketingCheck /><span>{benefit}</span></li>
               ))}
             </ul>
          </div>
        </div>
        </div>
      </div>
    );
  }
  if (verdict === "osakert") {
    return (
      <div className="overflow-hidden rounded-lg border border-brand-accent/40 bg-card shadow-sm">
        <div className="h-1.5 bg-brand-accent" />
        <div className="p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md bg-brand-accent/10">
            <AlertCircle className="h-6 w-6 text-brand-accent" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-brand-accent">Ditt resultat</p>
            <h2 className="mt-1 text-xl font-semibold text-foreground">Vi behöver veta mer</h2>
            <p className="mt-2 text-base text-muted-foreground leading-relaxed">
              Regler kan bero på detaljer i projektet. Kontrollera med Skatteverket för att vara
              säker. Många väljer att sätta upp personalliggare ändå — det är enkelt och kostar bara
              299 kr/mån per projekt.
            </p>
          </div>
        </div>
        </div>
      </div>
    );
  }
  const isPrivateExemption = verdict === "privat-undantag";
  return (
    <div className="overflow-hidden rounded-lg border border-primary/25 bg-card shadow-sm">
      <div className="h-1.5 bg-primary" />
      <div className="p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md bg-primary/10">
          <CheckCircle2 className="h-6 w-6 text-primary" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-brand-accent">Ditt resultat</p>
          <h2 className="mt-1 text-xl font-semibold text-foreground">Du behöver ingen personalliggare</h2>
          <p className="mt-2 text-base text-muted-foreground leading-relaxed">
            {isPrivateExemption
              ? "När byggherren är en privatperson som bygger för eget privat bruk och inte inom näringsverksamhet gäller undantaget från kravet på personalliggare, oavsett byggkostnad."
              : "Baserat på dina svar omfattas projektet inte av kravet på elektronisk personalliggare. Är du osäker — dubbelkolla alltid med Skatteverket."}
          </p>
        </div>
      </div>
      </div>
    </div>
  );
}
