import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { trackEvent } from "@/lib/tracker";
import { CheckCircle2, AlertCircle, ShieldCheck, RotateCcw, Tag } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";
import { Button } from "@/components/ui/button";
import { MarketingCheck } from "@/components/MarketingCheck";

// Kopia av /behover-jag-personalliggare för fysiska annonsutskick, med branschval först.
export const Route = createFileRoute("/testa")({
  head: () => ({
    meta: [
      { title: "Testa om du behöver personalliggare | Byggliggaren" },
      {
        name: "description",
        content:
          "Välj bransch och svara på några korta frågor – se på under en minut om Skatteverket kräver personalliggare i din verksamhet.",
      },
      { name: "robots", content: "noindex, follow" },
      { property: "og:title", content: "Testa om du behöver personalliggare" },
      {
        property: "og:description",
        content: "Snabbtest för bygg, restaurang, frisör, bilverkstad, tvätteri och grossist.",
      },
      { property: "og:url", content: "https://byggliggaren.com/testa" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/behover-jag-personalliggare" }],
  }),
  component: TestaPage,
});

type Answer = "ja" | "nej";
type Verdict = "kravs" | "osakert" | "behovs-inte" | "privat-undantag";
type Industry = "bygg" | "restaurang" | "frisor" | "fordonsservice" | "livsmedelsgrossist" | "tvatteri" | "annan";

import { Hammer, UtensilsCrossed, Scissors, Car, WashingMachine, Package, CircleHelp } from "lucide-react";

const INDUSTRIES: { value: Industry; label: string; icon: typeof Hammer }[] = [
  { value: "bygg", label: "Bygg", icon: Hammer },
  { value: "restaurang", label: "Restaurang, café, pizzeria", icon: UtensilsCrossed },
  { value: "frisor", label: "Frisör & skönhet", icon: Scissors },
  { value: "fordonsservice", label: "Bilverkstad & däck", icon: Car },
  { value: "tvatteri", label: "Tvätteri", icon: WashingMachine },
  { value: "livsmedelsgrossist", label: "Livsmedels-/tobaks­grossist", icon: Package },
  { value: "annan", label: "Annan bransch", icon: CircleHelp },
];

const PLACE: Record<Exclude<Industry, "bygg" | "annan">, { place: string; staff: string }> = {
  restaurang: { place: "restaurangen, caféet eller baren", staff: "i köket, i serveringen eller i kassan" },
  frisor: { place: "salongen", staff: "i salongen, t.ex. anställda, stolshyrare eller praktikanter" },
  fordonsservice: { place: "verkstaden", staff: "i verkstaden, t.ex. mekaniker, däckmontörer eller inhyrda" },
  tvatteri: { place: "tvätteriet", staff: "i tvätteriet eller vid inlämningen" },
  livsmedelsgrossist: { place: "lagret eller grossistlokalen", staff: "på lagret eller i lokalen, t.ex. bemanningspersonal" },
};

interface Question {
  id: string;
  text: string;
  options: { value: Answer; label: string }[];
}

const YN = [
  { value: "ja" as Answer, label: "Ja" },
  { value: "nej" as Answer, label: "Nej" },
];

const BYGG_QUESTIONS: Question[] = [
  { id: "privatbyggherre", text: "Är byggherren en privatperson som låter utföra arbetet för eget privat bruk, t.ex. renovering av den egna bostaden, och inte som en del av näringsverksamhet?", options: YN },
  { id: "typ", text: "Är arbetet bygg-, renoverings-, installations- eller markarbete?", options: YN },
  { id: "plats", text: "Utförs arbetet på en fysisk byggarbetsplats (t.ex. bostad, lokal eller tomt)?", options: YN },
  { id: "kostnad", text: "Uppskattas totalkostnaden överstiga 4 prisbasbelopp (236 800 kr år 2026)?", options: YN },
  { id: "aktorer", text: "Kommer fler än ett företag eller flera hantverkare arbeta på plats?", options: YN },
  { id: "tid", text: "Pågår arbetet över mer än en dag eller sker återkommande besök?", options: YN },
];

function otherQuestions(ind: Exclude<Industry, "bygg" | "annan">): Question[] {
  const p = PLACE[ind];
  return [
    { id: "lokal", text: `Bedriver du verksamheten i en egen lokal, t.ex. ${p.place}?`, options: YN },
    { id: "personal", text: `Arbetar någon annan än du själv och eventuella delägare ${p.staff}?`, options: YN },
  ];
}

type Answers = Record<string, Answer | undefined>;

function evaluateBygg(a: Answers): Verdict | null {
  if (!a.privatbyggherre) return null;
  if (a.privatbyggherre === "ja") return "privat-undantag";
  if (!a.typ) return null;
  if (a.typ === "nej") return "behovs-inte";
  if (!a.plats) return null;
  if (a.plats === "nej") return "behovs-inte";
  if (!a.kostnad || !a.aktorer || !a.tid) return null;
  if (a.aktorer === "ja" && a.kostnad === "ja" && a.tid === "ja") return "kravs";
  if (a.kostnad === "nej" && a.aktorer === "nej" && a.tid === "nej") return "behovs-inte";
  return "osakert";
}

function evaluateOther(a: Answers): Verdict | null {
  if (!a.lokal) return null;
  if (a.lokal === "nej") return "osakert";
  if (!a.personal) return null;
  if (a.personal === "ja") return "kravs";
  return "behovs-inte";
}

function TestaPage() {
  const [industry, setIndustry] = useState<Industry | null>(null);
  const [answers, setAnswers] = useState<Answers>({});

  const verdict = useMemo<Verdict | null>(() => {
    if (!industry || industry === "annan") return null;
    return industry === "bygg" ? evaluateBygg(answers) : evaluateOther(answers);
  }, [industry, answers]);

  useEffect(() => {
    if (!verdict) return;
    const labels: Record<Verdict, string> = {
      kravs: "Personalliggare krävs",
      osakert: "Osäkert – kan krävas",
      "behovs-inte": "Behövs inte",
      "privat-undantag": "Privatperson – undantag",
    };
    void trackEvent("liggare_test_result", `${labels[verdict]} (${industry}, utskick)`, {
      verdict,
      industry,
      answers,
      source: "print",
    });
  }, [verdict]);

  const visibleQuestions = useMemo(() => {
    if (!industry || industry === "annan") return [];
    if (industry !== "bygg") {
      const qs = otherQuestions(industry);
      return answers.lokal === "ja" ? qs : [qs[0]];
    }
    const out: Question[] = [BYGG_QUESTIONS[0]];
    if (answers.privatbyggherre === "nej") out.push(BYGG_QUESTIONS[1]);
    if (answers.typ === "ja") out.push(BYGG_QUESTIONS[2]);
    if (answers.typ === "ja" && answers.plats === "ja") out.push(...BYGG_QUESTIONS.slice(3));
    return out;
  }, [industry, answers]);

  const setAnswer = (id: string, value: Answer) => {
    setAnswers((prev) => {
      const ids = visibleQuestions.map((q) => q.id);
      const idx = ids.indexOf(id);
      // Nollställ efterföljande svar när ett tidigt svar ändras till en förgrening
      const next: Answers = {};
      ids.slice(0, idx).forEach((k) => (next[k] = prev[k]));
      next[id] = value;
      if (value === "ja" || industry === "bygg") {
        ids.slice(idx + 1).forEach((k) => (next[k] = prev[k]));
      }
      return next;
    });
  };

  const chooseIndustry = (v: Industry) => {
    setIndustry(v);
    setAnswers({});
    void trackEvent("liggare_test_industry", v, { industry: v, source: "print" });
  };

  const reset = () => {
    setIndustry(null);
    setAnswers({});
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <MarketingHeader />
      <main className="flex-1 mx-auto max-w-2xl px-4 py-10 w-full">
        <header>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            Behöver du personalliggare? Gör testet
          </h1>
          <p className="mt-3 text-muted-foreground">
            Välj din bransch och svara på några korta frågor, så får du en bedömning enligt
            Skatteverkets regler på under en minut.
          </p>
        </header>

        <section className="mt-8 space-y-5">
          <div className="border border-border rounded-lg bg-card p-5">
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-sm font-semibold flex items-center justify-center">1</span>
              <p className="font-medium leading-snug">Vilken bransch är du verksam i?</p>
            </div>
            <div className="mt-5 pl-9 grid grid-cols-3 sm:grid-cols-4 gap-x-3 sm:gap-x-4 gap-y-6">
              {INDUSTRIES.map((opt) => {
                const Icon = opt.icon;
                const selected = industry === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => chooseIndustry(opt.value)}
                    aria-pressed={selected}
                    className={`group flex flex-col items-center gap-2.5 rounded-xl p-2 -m-2 min-w-0 transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${selected ? "text-primary" : ""}`}
                  >
                    <span
                      className={`flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full border-2 bg-card shadow-sm transition-all duration-200 group-hover:shadow-md group-hover:border-primary/60 ${
                        selected ? "border-brand-accent ring-2 ring-brand-accent/30 text-brand-accent bg-brand-accent/5" : "border-border text-muted-foreground group-hover:text-primary"
                      }`}
                    >
                      <Icon className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={1.75} aria-hidden />
                    </span>
                    <span className={`max-w-full text-center text-xs sm:text-sm font-medium leading-tight break-words [overflow-wrap:anywhere] ${selected ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"}`}>
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {visibleQuestions.map((q, i) => (
            <div key={`${industry}-${q.id}`} className="border border-border rounded-lg bg-card p-5">
              <div className="flex items-start gap-3">
                <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-sm font-semibold flex items-center justify-center">
                  {i + 2}
                </span>
                <p className="font-medium leading-snug">{q.text}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 pl-9">
                {q.options.map((opt) => (
                  <Button
                    key={opt.value}
                    type="button"
                    variant={answers[q.id] === opt.value ? "default" : "outline"}
                    onClick={() => setAnswer(q.id, opt.value)}
                    className="min-w-20"
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
            </div>
          ))}
        </section>

        {industry === "annan" && (
          <section className="mt-8 rounded-lg border border-border bg-card p-5">
            <h2 className="text-xl font-semibold">Kravet gäller vissa branscher</h2>
            <p className="mt-2 text-muted-foreground">
              Personalliggare krävs inom bygg, restaurang, frisör- och skönhetsvård, fordonsservice,
              tvätteri samt livsmedels- och tobaksgrossist. Är du osäker på om din verksamhet räknas
              dit – kontrollera med Skatteverket.{" "}
              <Link to="/personalliggare-for" className="text-primary hover:underline">Se branscherna</Link>.
            </p>
          </section>
        )}

        {verdict && (
          <section className="mt-8" aria-live="polite">
            <ResultCard verdict={verdict} industry={industry} />

            {(verdict === "kravs" || verdict === "osakert") && (
              <div className="mt-4 rounded-xl border border-brand-accent/40 bg-brand-accent/5 p-4">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                  <Tag className="h-4 w-4 text-brand-accent" />
                  Testa med 20 % rabatt första månaden
                </p>
                <p className="mt-1 text-sm text-muted-foreground [text-wrap:pretty]">
                  Använd koden <span className="font-semibold text-foreground">TESTA20</span> vid
                  aktivering. 299 kr/mån exkl. moms — ingen bindningstid.
                </p>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <CtaPill to="/login" className="activate-pulse">{verdict === "kravs" ? "Kom igång med Byggliggaren" : "Kom igång — 299 kr/mån"}</CtaPill>
              <Button variant="ghost" size="sm" onClick={reset} className="gap-1.5">
                <RotateCcw className="h-4 w-4" /> Gör om testet
              </Button>
            </div>
            <div className="mt-3">
              <ProjectCounter />
            </div>

            <p className="mt-6 text-xs text-muted-foreground border-t border-border pt-4">
              Bedömningen är vägledande och baserad på dina svar. Kontrollera alltid med
              Skatteverket vad som gäller för just din verksamhet.
            </p>
          </section>
        )}
      </main>
      <MarketingFooter />
    </div>
  );
}

function ResultCard({ verdict, industry }: { verdict: Verdict; industry: Industry | null }) {
  const where = industry === "bygg" ? "projektet" : "verksamheten";
  const content = {
    kravs: {
      icon: <ShieldCheck className="h-6 w-6" />,
      box: "bg-primary text-primary-foreground",
      title: "Du behöver en personalliggare",
      text: `Dina svar tyder på att ${where} omfattas av Skatteverkets krav. Med Byggliggaren kommer ni enkelt igång med en elektronisk personalliggare – direkt i mobilen eller på webben.`,
    },
    osakert: {
      icon: <AlertCircle className="h-6 w-6 text-brand-accent" />,
      box: "bg-brand-accent/10",
      title: "Personalliggare kan krävas",
      text: "Det beror på detaljer i din verksamhet. Kontrollera med Skatteverket för att vara säker. Många väljer att ha personalliggare ändå – det är enkelt och kostar 299 kr/mån.",
    },
    "behovs-inte": {
      icon: <CheckCircle2 className="h-6 w-6 text-primary" />,
      box: "bg-primary/10",
      title: "Du behöver troligen ingen personalliggare",
      text:
        industry === "bygg"
          ? "Baserat på dina svar omfattas projektet inte av kravet. Är du osäker – dubbelkolla med Skatteverket."
          : "Arbetar bara du själv och eventuella delägare gäller normalt undantaget. Så fort du anställer eller tar in extrapersonal gäller kravet.",
    },
    "privat-undantag": {
      icon: <CheckCircle2 className="h-6 w-6 text-primary" />,
      box: "bg-primary/10",
      title: "Du behöver ingen personalliggare",
      text: "När byggherren är en privatperson som bygger för eget privat bruk gäller undantaget, oavsett byggkostnad.",
    },
  }[verdict];
  return (
    <div className="overflow-hidden rounded-lg border border-primary/25 bg-card shadow-sm">
      <div className="h-1.5 bg-brand-accent" />
      <div className="p-5 sm:p-6 flex items-start gap-4">
        <div className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-md ${content.box}`}>
          {content.icon}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase text-brand-accent">Ditt resultat</p>
          <h2 className="mt-1 text-xl font-semibold text-foreground">{content.title}</h2>
          <p className="mt-2 text-base text-muted-foreground leading-relaxed">{content.text}</p>
          {verdict === "kravs" && (
            <ul className="mt-4 space-y-2 text-sm text-foreground">
              {["Enkel in- och utcheckning med QR-kod", "Se vilka som är på plats i realtid", "Inga kort eller kortläsare behövs"].map((benefit) => (
                <li key={benefit} className="flex items-start gap-2"><MarketingCheck /><span>{benefit}</span></li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
