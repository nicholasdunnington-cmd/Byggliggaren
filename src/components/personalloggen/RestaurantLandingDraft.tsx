import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Play } from "lucide-react";
import { LoggenHeader, LoggenFooter } from "@/components/personalloggen/LoggenLayout";
import { LOGGEN_FAQ } from "@/data/personalloggen-landing-faq";
import { MarketingCheck } from "@/components/MarketingCheck";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { StickyMobileCta } from "@/components/StickyMobileCta";
import { StoreBadges } from "@/components/StoreBadges";
import { RESTAURANGBOKEN_STORE_LINKS } from "@/lib/app-store-links";
import { RESTAURANT_MANUAL_PATH } from "@/lib/restaurant-manual";
import heroImage from "@/assets/restaurangboken-stampling-surfplatta.webp.asset.json";
import { RestaurantIntroFilm } from "./RestaurantIntroFilm";

const linkClass = "text-primary underline underline-offset-4";
// Bockarna har samma grågröna färg som startknappen, inte sajtens gula accent.
const checkClass = "bg-primary text-primary-foreground";

const PARTS = [
  {
    title: "Schema och passbyten",
    intro: "Lägg veckan på några minuter och låt personalen lösa bytena själva.",
    points: [
      "Veckans pass per avdelning – matsal, kök, bar och disk",
      "Personalen ser sina pass i mobilen så fort schemat publiceras",
      "Lediga pass läggs ut och tas direkt i mobilen",
      "Schemalagd tid jämförs med stämplad tid, med OB-timmar inför lönen",
    ],
    links: [
      { to: "/schemalaggning-restaurang", label: "Schemaläggning för restaurang" },
      { to: "/ob-restaurang", label: "OB i restaurang" },
    ],
  },
  {
    title: "Personalliggare med QR-kod",
    intro: "Personalen stämplar in och ut med sin egen mobil vid personalingången.",
    points: [
      "Ingen kortläsare eller annan hårdvara",
      "Varje stämpling hamnar direkt i personalliggaren",
      "Visas på skärmen eller exporteras vid ett kontrollbesök",
      "Incheckningen finns på 22 språk",
    ],
    links: [
      { to: "/personalliggare-restaurang", label: "Personalliggare för restaurang" },
      { to: "/stampelklocka-restaurang", label: "Digital stämpelklocka" },
    ],
  },
  {
    title: "Egenkontroll för livsmedel",
    intro: "Kyl, frys, varmhållning och rengöring fylls i på mobilen i stället för i pärmen.",
    points: [
      "Signeras med ett klick av den som har passet",
      "Egna kontrollpunkter, till exempel fler kylar",
      "Avvikelser sparas tillsammans med åtgärden",
      "Månadens rapport är klar när kommunen kommer på kontroll",
    ],
    links: [{ to: "/egenkontroll-restaurang", label: "Digital egenkontroll för restaurang" }],
  },
] as const;

const TRUST = [
  { title: "Fast pris, inga licenser per anställd", text: "849 kr i månaden oavsett om ni är tre eller trettiofem. Extrapersonal och säsongsanställda kostar inget extra." },
  { title: "Flera verksamhetsställen", text: "Restaurang, bar och uteservering får var sitt abonnemang i samma inloggning, med egna QR-skyltar och scheman." },
  { title: "Ingen bindningstid", text: "Första månaden är gratis. Därefter betalar ni per månad och avslutar när ni vill." },
];

export function RestaurantLandingDraft() {
  const showFilm = () => document.getElementById("film")?.scrollIntoView({ behavior: "smooth", block: "center" });

  return (
    <div className="theme-loggen min-h-screen bg-background text-foreground pb-48 md:pb-10">
      <LoggenHeader />
      <main>
        <section className="relative isolate -mt-6 overflow-hidden bg-landing-hero text-landing-hero-foreground" aria-labelledby="landing-title">
          <div className="mx-auto max-w-5xl px-4 py-5 sm:py-14 lg:py-20">
            <div className="max-w-2xl lg:max-w-136">
              <h1 id="landing-title" className="text-3xl leading-tight tracking-tight sm:text-5xl [text-wrap:balance]">
                Schema, personalliggare och egenkontroll för restaurang
              </h1>
              <p className="mt-2 text-xl font-medium text-landing-hero-muted sm:text-2xl">Fast pris. Inga licenser per anställd.</p>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-landing-hero-muted sm:mt-5 sm:text-lg">
                Ett system för veckans schema, in- och utstämpling och kökets egenkontroll. Allt sköts i mobilen – ingen extra hårdvara.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3">
                <Link to="/login" data-start-cta className="inline-flex items-center gap-2 rounded-full bg-restaurant-start px-6 py-3 text-base font-semibold text-restaurant-start-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-restaurant-start">
                  Prova gratis i 30 dagar
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <button type="button" onClick={showFilm} className="inline-flex items-center gap-2 rounded-full border border-landing-hero-foreground/40 px-4 py-3 text-sm font-semibold transition-colors hover:bg-landing-hero-foreground/10 sm:px-5 sm:text-base">
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Se filmen (60 sek)
                </button>
              </div>
              <div className="mt-2">
                <StoreBadges links={RESTAURANGBOKEN_STORE_LINKS} />
              </div>
              <p className="mt-3 text-sm text-landing-hero-muted">Därefter 849 kr/mån per verksamhet, exkl. moms. Ingen bindningstid.</p>
              <p className="mt-1 text-sm text-landing-hero-muted">App för iPhone och Android, eller direkt i webbläsaren. Allt ingår i priset.</p>
            </div>
          </div>
          {/* Samma bild i mobil (under texten) och på dator (till höger), så den bara hämtas en gång. */}
          <img
            src={heroImage.url}
            alt="Personal stämplar in på restaurangens surfplatta"
            width={1600}
            height={900}
            fetchPriority="high"
            className="block aspect-video w-full object-cover lg:absolute lg:inset-y-0 lg:right-0 lg:-z-20 lg:aspect-auto lg:h-full lg:w-[54%] lg:object-[30%_50%]"
          />
          <div className="absolute inset-y-0 right-0 -z-10 hidden w-[54%] bg-linear-to-r from-landing-hero via-landing-hero/45 via-30% to-transparent lg:block" aria-hidden="true" />
        </section>

        <div className="border-b border-border bg-surface">
          <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
            <RestaurantIntroFilm />
            <a href={RESTAURANT_MANUAL_PATH} target="_blank" rel="noopener" className={"mt-5 inline-flex items-center gap-2 text-sm font-semibold " + linkClass}>
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Läs användarhandboken (PDF)
            </a>
          </div>
        </div>

        <section className="mx-auto max-w-5xl px-4 py-10 sm:py-14" aria-labelledby="parts-title">
          <h2 id="parts-title" className="text-2xl tracking-tight">Tre delar i samma system</h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">Allt ingår i priset. Stäng av det ni inte använder.</p>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {PARTS.map((part) => (
              <article key={part.title} className="flex flex-col rounded-xl border border-border bg-card p-5 shadow-sm">
                <h3 className="text-lg">{part.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{part.intro}</p>
                <ul className="mt-4 flex-1 space-y-3 text-sm">
                  {part.points.map((text) => (
                    <li key={text} className="flex gap-3"><MarketingCheck className={checkClass} /><span>{text}</span></li>
                  ))}
                </ul>
                <p className="mt-5 flex flex-col gap-1.5 border-t border-border pt-4 text-sm font-semibold">
                  {part.links.map((l) => <Link key={l.to} to={l.to} className={linkClass}>{l.label}</Link>)}
                </p>
              </article>
            ))}
          </div>
          <div className="mt-4"><SkatteverketSource topic="restaurant" /></div>
        </section>

        <section id="pris" className="scroll-mt-20 border-y border-border bg-surface" aria-labelledby="price-title">
          <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:items-start">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <h2 id="price-title" className="text-lg">Ett pris för hela verksamheten</h2>
              <p className="mt-3 flex flex-wrap items-baseline gap-x-2"><span className="text-4xl font-semibold">849 kr</span><span className="text-muted-foreground">/mån, exkl. moms</span></p>
              <p className="mt-2 text-sm font-semibold text-primary">Första månaden gratis – därefter debiteras månadspriset</p>
              <p className="mt-1 text-sm text-muted-foreground">Obegränsat antal anställda · Webb och app ingår</p>
              <Link to="/login" className="mt-5 hidden items-center gap-2 rounded-full bg-primary px-6 py-3 text-base font-semibold text-primary-foreground hover:opacity-90 md:inline-flex">
                Prova gratis i 30 dagar <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
              <p className="mt-4"><Link to="/pris" className={"text-sm font-semibold " + linkClass}>Se priset och allt som ingår</Link></p>
            </div>
            <ul className="grid gap-6">
              {TRUST.map(({ title, text }) => (
                <li key={title} className="flex items-start gap-3">
                  <MarketingCheck size="md" className={checkClass} />
                  <div><h3 className="text-base">{title}</h3><p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-4xl space-y-3 px-4 py-10 sm:py-14">
          <h2 className="text-2xl tracking-tight">Vanliga frågor</h2>
          {LOGGEN_FAQ.map((f) => (
            <details key={f.q} className="rounded-xl border border-border bg-card p-4">
              <summary className="cursor-pointer font-semibold">{f.q}</summary>
              <p className="mt-2 leading-relaxed text-muted-foreground">{f.node ?? f.a}</p>
            </details>
          ))}
          <p className="flex flex-wrap gap-x-6 gap-y-2 pt-3 text-sm font-semibold">
            <Link to="/starta-restaurang" className={linkClass}>Ska du starta restaurang eller café?</Link>
            <Link to="/blogg" className={linkClass}>Guider om kontrollbesök och personalrutiner</Link>
          </p>
        </section>
      </main>
      <LoggenFooter />
      <StickyMobileCta brand="personalloggen" />
    </div>
  );
}
