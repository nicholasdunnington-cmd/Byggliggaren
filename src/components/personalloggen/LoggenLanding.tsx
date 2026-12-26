import { LoggenHeader, LoggenFooter } from "@/components/personalloggen/LoggenLayout";
export { LoggenHeader, LoggenFooter } from "@/components/personalloggen/LoggenLayout";
import { LOGGEN_FAQ } from "@/data/personalloggen-landing-faq";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen } from "lucide-react";
import { RESTAURANT_MANUAL_PATH } from "@/lib/restaurant-manual";
import { StickyMobileCta } from "@/components/StickyMobileCta";
import heroAsset from "@/assets/restaurangboken-incheckning-app.webp.asset.json";
import { LoggenBuyerGuide } from "@/components/personalloggen/LoggenBuyerGuide";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { RestaurantIntroFilm } from "./RestaurantIntroFilm";
import { trackRestaurantCta } from "@/lib/restaurant-cta-tracking";

const STEPS = [
  ["Lägg upp verksamheten och personalen", "Skapa ett konto, ge verksamheten ett namn och lägg till personalen. Det tar en stund vid datorn eller i mobilen."],
  ["Sätt upp QR-skylten", "Skriv ut verksamhetens QR-kod och sätt den vid personalingången. Personalen stämplar in och ut med sin egen mobil – ingen extra hårdvara."],
  ["Lägg schemat och följ upp", "Publicera veckans pass i personalens mobil. Stämplingarna hamnar i personalliggaren och blir en tidrapport med OB-timmar inför lönen."],
];

const linkClass = "text-primary underline underline-offset-2";

export function LoggenLanding() {
  return (
    <div className="theme-loggen min-h-screen bg-background text-foreground pb-48 md:pb-10">
      <LoggenHeader />

      <main className="mx-auto max-w-5xl px-4 space-y-8">
        <div className="grid md:grid-cols-2 gap-6 md:gap-10 md:items-start">
          {/* Vänster: bild, rubrik, pris och start – samma uppställning som Byggliggaren */}
          <div className="min-w-0">
            <img
              src={heroAsset.url}
              alt="Restaurangboken i mobilen: personalen checkar in till passet och dagens egenkontroll fylls i"
              width={1600}
              height={900}
              fetchPriority="high"
              className="w-full aspect-[16/9] object-cover rounded-xl border border-border"
            />
            <h1 className="mt-4 text-3xl md:text-4xl font-semibold leading-tight">
              Schemaläggning, personalliggare och egenkontroll för restaurang
            </h1>
            <p className="mt-3 text-base md:text-lg text-muted-foreground">
              Ett system för schemat, personalliggaren och egenkontrollen. Allt sköts i mobilen – ingen extra hårdvara.
            </p>

            <section id="pris" className="mt-4 scroll-mt-20 rounded-xl border border-border bg-card px-4 py-3">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-3xl md:text-4xl font-semibold">849 kr</span>
                <span className="text-base">/mån per verksamhet</span>
              </p>
              <p className="mt-1 text-sm font-semibold text-primary">Första månaden gratis – därefter debiteras månadspriset</p>
              <p className="mt-1 text-sm text-muted-foreground">Exkl. moms · Ingen bindningstid · Webb + app ingår</p>
              <p className="mt-1 text-sm text-muted-foreground">Priset gäller per verksamhetsställe. Obegränsat antal anställda ingår.</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
                <Link to="/pris" onClick={() => trackRestaurantCta("pricing", "home_price")} className={"text-sm " + linkClass}>Se priset och allt som ingår</Link>
                <a href={RESTAURANT_MANUAL_PATH} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
                  <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Läs användarhandboken
                </a>
              </div>
            </section>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link
                to="/login"
                onClick={() => trackRestaurantCta("signup", "home_hero")}
                className="hidden md:inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-6 py-3 text-base font-semibold hover:opacity-90"
              >
                Prova gratis i 30 dagar <ArrowRight className="h-5 w-5" />
              </Link>
              <a href="#sa-fungerar-det" onClick={() => trackRestaurantCta("how_it_works", "home_hero")} className={"text-sm font-semibold " + linkClass}>
                Se hur det fungerar
              </a>
            </div>
          </div>

          {/* Höger: de tre delarna som ingår */}
          <div className="min-w-0 space-y-3">
            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="text-lg md:text-xl font-semibold">Schemaläggning och OB</h2>
              <p className="mt-1.5 leading-relaxed text-muted-foreground">
                Lägg veckans pass i en tydlig veckovy. Personalen ser sitt schema i mobilen, och kvälls- och helgtimmar
                delas upp enligt Gröna riksavtalet som standard – eller efter era egna OB-tider.
              </p>
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <Link to="/schemalaggning-restaurang" className={linkClass}>Schemaläggning för restaurang</Link>
                <Link to="/personalplanering-restaurang" className={linkClass}>Personalplanering för restaurang</Link>
                <Link to="/ob-restaurang" className={linkClass}>OB i restaurang</Link>
                <Link to="/tidrapportering-restaurang" className={linkClass}>Tidrapportering för restaurang</Link>
              </p>
            </section>
            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="text-lg md:text-xl font-semibold">Personalliggare med QR-kod</h2>
              <p className="mt-1.5 leading-relaxed text-muted-foreground">
                Personalen stämplar in och ut med mobilen vid personalingången. Varje stämpling hamnar i
                personalliggaren, som du visar direkt på skärmen vid en kontroll. Verksamhetsutövaren ansvarar för att
                uppgifterna förs korrekt.
              </p>
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <Link to="/personalliggare-restaurang" className={linkClass}>Personalliggare för restaurang</Link>
                <Link to="/stampelklocka-restaurang" className={linkClass}>Digital stämpelklocka för restaurang</Link>
              </p>
              <div className="mt-2"><SkatteverketSource topic="restaurant" /></div>
            </section>
            <section className="rounded-xl border border-border bg-card p-5">
              <h2 className="text-lg md:text-xl font-semibold">Egenkontroll för livsmedel</h2>
              <p className="mt-1.5 leading-relaxed text-muted-foreground">
                Kyl, frys, varmhållning, rengöring och hygien fylls i på mobilen och signeras med ett klick. Avvikelser
                sparas med åtgärd, och månadens rapport är klar när kommunen kommer på kontroll.
              </p>
              <p className="mt-2 text-sm">
                <Link to="/egenkontroll-restaurang" className={linkClass}>Digital egenkontroll för restaurang</Link>
              </p>
            </section>
          </div>
        </div>

        <RestaurantIntroFilm />

        <section id="sa-fungerar-det" className="scroll-mt-20 space-y-4">
          <h2 className="text-xl md:text-2xl font-semibold">Så fungerar det – tre steg</h2>
          <ol className="grid gap-4 md:grid-cols-3">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="rounded-xl border border-border bg-card p-5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{i + 1}</span>
                <h3 className="mt-3 font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
          <Link
            to="/login"
            onClick={() => trackRestaurantCta("signup", "home_steps")}
            className="hidden md:inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-6 py-3 text-base font-semibold hover:opacity-90"
          >
            Prova gratis i 30 dagar <ArrowRight className="h-5 w-5" />
          </Link>
        </section>

        <LoggenBuyerGuide />

        <p className="flex flex-wrap gap-x-5 gap-y-1">
          <Link to="/starta-restaurang" className={linkClass}>Ska du starta restaurang eller café? Se checklistan med alla tillstånd.</Link>
          <Link to="/blogg" className={linkClass}>Läs våra guider om kontrollbesök, personalrutiner och tidrapportering.</Link>
        </p>

        <section className="border-t border-border pt-6 space-y-3">
          <h2 className="text-xl font-semibold">Bakom Restaurangboken</h2>
          <p className="text-muted-foreground leading-relaxed">Tjänsten drivs av Valverick AB, org.nr 559573-1869, i Sverige. Våra regelguider länkar till Skatteverkets egna uppgifter och skiljer lagkrav från hur tjänsten fungerar.</p>
          <p><Link to="/om-oss" className="text-primary underline">Om oss</Link> · <Link to="/kontakt" className="text-primary underline">Kontakta oss</Link></p>
        </section>

        <section id="faq" className="space-y-3">
          <h2 className="text-xl md:text-2xl font-semibold">Vanliga frågor om restaurangboken.se</h2>
          {LOGGEN_FAQ.map((f) => (
            <details key={f.q} className="rounded-xl border border-border bg-card p-4">
              <summary className="cursor-pointer font-semibold">{f.q}</summary>
              <p className="mt-2 text-base text-muted-foreground leading-relaxed">{f.node ?? f.a}</p>
            </details>
          ))}
        </section>
      </main>

      <LoggenFooter />

      <StickyMobileCta brand="personalloggen" />
    </div>
  );
}

