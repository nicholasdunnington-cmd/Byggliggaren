import { SwedishCityTicker } from "@/components/SwedishCityTicker";
import { LoggenHeader, LoggenFooter } from "@/components/personalloggen/LoggenLayout";
export { LoggenHeader, LoggenFooter } from "@/components/personalloggen/LoggenLayout";
import { LOGGEN_FAQ } from "@/data/personalloggen-landing-faq";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck, BookOpen } from "lucide-react";
import { RESTAURANT_MANUAL_PATH } from "@/lib/restaurant-manual";
import { StickyMobileCta } from "@/components/StickyMobileCta";
import heroAsset from "@/assets/personalloggen-hero.jpg.asset.json";
import { MarketingCheck } from "@/components/MarketingCheck";
import { LoggenBuyerGuide } from "@/components/personalloggen/LoggenBuyerGuide";
import { InstallAppButton } from "@/components/InstallAppButton";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { trackRestaurantCta } from "@/lib/restaurant-cta-tracking";

const BENEFITS = [
  ["Schema och tid på ett ställe", "planera veckans pass och följ upp arbetstiden – i samma vy som personalliggaren."],
  ["Enkel och smidig", "sköt schemat och personalliggaren i webbläsaren eller appen."],
  ["App eller webb", "använd den kostnadsfria appen eller tjänsten direkt i webbläsaren på en iPad i lokalen, båda ingår i priset."],
  ["Obegränsat antal personer", "ett fast pris för upp till tre verksamhetsställen."],
  ["22 språk", "alla ska kunna använda tjänsten."],
  ["Automatisk OB-beräkning", "kvällar, nätter och helger räknas enligt Gröna riksavtalet som standard – eller efter era egna OB-tider."],
  ["Avvikelser mot schemat", "se direkt vem som stämplat tidigare, senare eller utan schema – innan timmarna godkänns."],
  ["Löneunderlag till byrån", "exportera månadens ordinarie timmar, OB-timmar och personalmåltider per anställd."],
];

const STEPS = [
  ["Lägg upp verksamheten och personalen", "Skapa ett konto, fyll i verksamhetens uppgifter och lägg till personalen. Det tar en stund vid datorn eller i mobilen."],
  ["Sätt upp QR-skylten", "Skriv ut verksamhetens QR-kod och sätt den vid personalingången. Personalen stämplar in och ut med sin egen mobil – ingen extra hårdvara."],
  ["Lägg schemat och följ upp", "Publicera veckans pass i personalens mobil. Stämplingarna hamnar i personalliggaren och blir en tidrapport med OB-timmar inför lönen."],
];

export function LoggenLanding() {
  return (
    <div className="theme-loggen min-h-screen bg-background text-foreground pb-48 md:pb-10">
      <LoggenHeader />

      <main className="mx-auto max-w-5xl px-4 space-y-8">
        <div className="grid md:grid-cols-2 gap-6 md:gap-10 md:items-center">
          <div className="relative">
            <img
              src={heroAsset.url}
              alt="Caféägare planerar veckans schema på en surfplatta vid disken"
              width={1280}
              height={720}
              fetchPriority="high"
              className="w-full aspect-[16/9] object-cover rounded-xl border border-border"
            />
            <div className="relative -mt-8 mx-3 md:mx-5 rounded-xl border border-border bg-card px-4 py-3 shadow-sm">
              <p className="flex flex-wrap items-center gap-x-1.5 text-sm md:text-base font-medium">
                <ShieldCheck className="h-5 w-5 shrink-0 text-primary" />
                Schema, tid och personalliggare – samlat på ett ställe
              </p>
              <div className="mt-1"><SwedishCityTicker prefix="Vi är aktiva på caféer och restauranger i" /></div>
            </div>
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-semibold leading-tight">
              Schemaläggning och digital personalliggare för restaurang
            </h1>
            <p className="mt-3 text-lg font-medium">Personalschema, stämpelklocka och personalliggare i ett och samma system.</p>
            <p className="mt-3 text-base md:text-lg text-muted-foreground">
              Restaurangboken är ett personalsystem för restauranger och caféer. Lägg schemat, låt personalen stämpla in med QR-kod i mobilen och få tidrapport och personalliggare på köpet – 849 kr/mån med obegränsat antal anställda.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                onClick={() => trackRestaurantCta("signup", "home_hero")}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-6 py-3 text-base font-semibold hover:opacity-90"
              >
                Prova gratis i 30 dagar <ArrowRight className="h-5 w-5" />
              </Link>
              <a
                href="#sa-fungerar-det"
                onClick={() => trackRestaurantCta("how_it_works", "home_hero")}
                className="inline-flex items-center justify-center rounded-lg border border-border bg-card px-6 py-3 text-base font-semibold hover:bg-muted"
              >
                Se hur det fungerar
              </a>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Första månaden gratis · Ingen bindningstid · Ingen extra hårdvara</p>
            <div className="mt-3"><InstallAppButton variant="outline" label="Installera appen – gratis" /></div>
          </div>
        </div>

        <ul className="space-y-3">
          {BENEFITS.map(([title, text]) => (
            <li key={title} className="flex items-start gap-3 text-base">
              <MarketingCheck size="md" className="bg-primary text-primary-foreground" />
              <span><strong className="font-semibold">{title}</strong> – {text}</span>
            </li>
          ))}
        </ul>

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
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-6 py-3 text-base font-semibold hover:opacity-90"
          >
            Prova gratis i 30 dagar <ArrowRight className="h-5 w-5" />
          </Link>
        </section>

        <section id="pris" className="rounded-xl border border-border bg-card p-5 md:p-6">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-4xl md:text-5xl font-semibold">849 kr</span>
            <span className="text-base md:text-lg">/mån per verksamhet</span>
          </p>
          <p className="mt-1 text-sm font-semibold text-primary">Första månaden gratis – därefter debiteras månadspriset</p>
          <p className="mt-1 text-sm text-muted-foreground">Exkl. moms · Ingen bindningstid · Webb + app ingår</p>
          <p className="mt-1 text-sm text-muted-foreground">Upp till tre verksamhetsställen ingår – varje ställe får egen personalliggare och QR-kod.</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to="/pris" onClick={() => trackRestaurantCta("pricing", "home_price")} className="inline-block text-primary underline">Se priset och allt som ingår</Link>
            <a href={RESTAURANT_MANUAL_PATH} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
              Läs användarhandboken
            </a>
          </div>
        </section>

        <LoggenBuyerGuide />

        <section className="space-y-3 text-base leading-relaxed">
          <h2 className="text-xl md:text-2xl font-semibold">Schemaläggning som håller i vardagen</h2>
          <p>
            I ett café eller en restaurang ändrar sig veckan snabbt. I restaurangboken.se lägger du in passen i en
            tydlig veckovy, personalen ser sitt schema i mobilen och du ser direkt vem som är på plats. När passet
            börjar checkar personalen in med QR-kod – schemat och närvaron hänger alltid ihop.
            {" "}<Link to="/schemalaggning-restaurang" className="text-primary underline">Läs om schemaläggning för restaurang</Link>{" "}eller om{" "}<Link to="/personalplanering-restaurang" className="text-primary underline">personalplanering för restaurang</Link>.
          </p>
          <h2 className="text-xl md:text-2xl font-semibold pt-2">Digital stämpelklocka för café och restaurang</h2>
          <p>
            Ersätt den gamla stämpelklockan med mobilen. Personalen stämplar in och ut genom att skanna verksamhetens
            QR-kod – ingen extra hårdvara, inga stämpelkort och inga brickor. Instämplingen hamnar direkt i
            personalliggaren och i tidrapporten, och du ser i realtid vem som är på plats i köket, i kassan eller i
            serveringen. Glömmer någon att stämpla ut kan du rätta tiden i efterhand.
            {" "}<Link to="/stampelklocka-restaurang" className="text-primary underline">Så fungerar den digitala stämpelklockan för restaurang.</Link>
          </p>
          <h2 className="text-xl md:text-2xl font-semibold pt-2">Personalliggare som möter Skatteverkets krav</h2>
          <p>
            Restauranger och caféer omfattas normalt av kravet på personalliggare, men det finns undantag.
            Registrera de personer som omfattas när arbetspassen börjar och slutar. Restaurangboken hjälper er
            att samla uppgifterna och visa dem vid kontroll; verksamhetsutövaren ansvarar för att de förs korrekt.
            {" "}<Link to="/personalliggare-restaurang" className="text-primary underline">Läs om personalliggare för restaurang och vilka regler som gäller.</Link>
          </p>
          <SkatteverketSource topic="restaurant" />
          <h2 className="text-xl md:text-2xl font-semibold pt-2">Tiduppföljning som blir underlag för lön</h2>
          <p>
            In- och utcheckningarna ger en tidrapport per anställd som du kan exportera och använda som underlag för
            lönen. Jämför schemalagd tid med faktiskt arbetad tid utan papperslappar och manuella summeringar.
            Kvälls- och helgtimmar delas upp automatiskt.
            {" "}<Link to="/tidrapportering-restaurang" className="text-primary underline">Läs om tidrapportering för restaurang.</Link>
            {" "}<Link to="/ob-restaurang" className="text-primary underline">Se när OB gäller i restaurang och vad tillägget är per timme.</Link>
          </p>
          <p><Link to="/starta-restaurang" className="text-primary underline">Ska du starta restaurang eller café? Se checklistan med alla tillstånd.</Link></p>
          <p><Link to="/blogg" className="text-primary underline">Läs våra guider om kontrollbesök, personalrutiner och tidrapportering.</Link></p>
        </section>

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

