export { loggenFunktionHead, loggenPrisHead, loggenOmOssHead } from "@/lib/personalloggen-pages-head";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Store, QrCode, ShieldCheck, CalendarDays, BookOpen, X } from "lucide-react";
import { MarketingCheck } from "@/components/MarketingCheck";
import { Mail } from "lucide-react";
import { LoggenHeader, LoggenFooter } from "@/components/personalloggen/LoggenLayout";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { CtaPill } from "@/components/CtaPill";
import { RESTAURANT_MANUAL_PATH } from "@/lib/restaurant-manual";
import heroAsset from "@/assets/restaurangboken-hero-app.jpg.asset.json";

function Cta({ children = "Kom igång" }: { children?: React.ReactNode }) {
  return (
    <Link
      to="/login"
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-6 py-3 text-base font-semibold hover:opacity-90"
    >
      {children} <ArrowRight className="h-5 w-5" />
    </Link>
  );
}

function Check({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 text-base">
      <MarketingCheck size="md" className="bg-primary text-primary-foreground" />
      <span>{children}</span>
    </li>
  );
}

const STEPS = [
  { icon: Store, title: "1. Skapa din verksamhet", text: "Fyll i namn, adress och organisationsnummer. Klart på några minuter." },
  { icon: CalendarDays, title: "2. Lägg veckans schema", text: "Planera passen i veckovyn – personalen ser sitt schema direkt." },
  { icon: QrCode, title: "3. Sätt upp QR-koden", text: "Skriv ut skylten och sätt den vid personalingången eller disken." },
  { icon: ShieldCheck, title: "4. Redo för kontroll", text: "Visa direkt vem som är på plats och exportera personalliggaren när Skatteverket kommer." },
];

export function LoggenFunktion() {
  return (
    <div className="theme-loggen min-h-screen bg-background text-foreground pb-10">
      <LoggenHeader />
      <main className="mx-auto max-w-5xl px-4 space-y-10">
        <section className="pt-4">
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-[1.15]">
            Så fungerar restaurangboken.se
          </h1>
          <p className="mt-3 text-base md:text-lg text-muted-foreground max-w-2xl">
            Fyra enkla steg – sedan håller schemat, tiderna och personalliggaren ihop av sig själva.
          </p>
        </section>

        <ol className="grid md:grid-cols-2 gap-4">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-xl border border-border bg-card p-5">
              <Icon className="h-7 w-7 text-primary" />
              <h2 className="mt-3 text-lg font-semibold">{title}</h2>
              <p className="mt-1 text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>

        <section>
          <h2 className="text-xl md:text-2xl font-semibold">Allt du behöver i verksamheten</h2>
          <ul className="mt-4 space-y-3">
            <Check><strong>Schemaläggning med veckovy</strong> – planera passen, personalen ser sitt schema i mobilen.</Check>
            <Check><strong>Digital stämpelklocka</strong> – personalen stämplar in och ut med QR-kod i mobilen eller på en iPad.</Check>
            <Check><strong>Tiduppföljning</strong> – jämför schemalagd tid med faktiskt arbetad tid per anställd.</Check>
            <Check><strong>Live-vy</strong> – se vem som jobbar just nu, även från hemmet.</Check>
            <Check><strong>Obegränsat antal anställda</strong> – ägare, extrapersonal och familjemedlemmar.</Check>
            <Check><strong>22 språk</strong> – alla i personalen förstår incheckningen.</Check>
            <Check><strong>Export vid kontroll</strong> – PDF, Excel och CSV direkt i mobilen.</Check>
            <Check><strong>Inspektionsläge</strong> – visa personalliggaren för Skatteverket på plats.</Check>
            <Check><strong>Sparas säkert i molnet</strong> – inga papperslistor att tappa bort.</Check>
          </ul>
        </section>

        <section className="space-y-3 leading-relaxed">
          <h2 className="text-xl md:text-2xl font-semibold">Personalliggare i restaurangbranschen</h2>
          <p>
            Restauranger och caféer omfattas normalt av kravet på personalliggare, men det finns undantag.
            De som omfattas ska registreras med rätt identitetsuppgifter och början och slutet på varje arbetspass.
            Verksamhetsutövaren ansvarar för att liggaren förs korrekt.
          </p>
          <SkatteverketSource topic="restaurant" />
          <Link to="/personalliggare-restaurang" className="block text-primary underline">Personalliggare för restaurang: krav och rutiner</Link>
          <Link to="/stampelklocka-restaurang" className="block text-primary underline">Digital stämpelklocka för restaurang: incheckning och arbetad tid</Link>
          <Link to="/tidrapportering-restaurang" className="block text-primary underline">Tidrapportering för restaurang: från stämpling till löneunderlag</Link>
          <Link to="/personalplanering-restaurang" className="block text-primary underline">Personalplanering för restaurang: rätt bemanning per pass</Link>
          <Link to="/schemalaggning-restaurang" className="block text-primary underline">Schemaläggning för restaurang: från utkast till godkända timmar</Link>
          <Link to="/egenkontroll-restaurang" className="block text-primary underline">Egenkontroll för restaurang: temperaturlogg och rutiner i mobilen</Link>
          <Link to="/ob-restaurang" className="block text-primary underline">OB i restaurang: tider och tillägg per timme</Link>
        </section>

        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-xl font-semibold">Kom igång idag</h2>
          <p className="mt-1 text-muted-foreground">849 kr/mån · upp till tre verksamhetsställen · första månaden gratis · ingen bindningstid</p>
          <div className="mt-4"><Cta /></div>
        </div>
      </main>
      <LoggenFooter />
    </div>
  );
}

const PRICE_FEATURES = [
  { title: "Schemaläggning och OB", text: "Planera veckans pass och publicera dem till personalens mobil. Följ upp arbetad tid och OB-timmar med egna inställningar.", to: "/schemalaggning-restaurang" },
  { title: "Personalliggare med QR-kod", text: "Personalen stämplar in och ut i mobilen. Se vilka som är på plats och visa personalliggaren vid kontroll.", to: "/personalliggare-restaurang" },
  { title: "Egenkontroll för livsmedel", text: "Logga temperaturer och rutiner, signera med ett klick och spara avvikelser med åtgärd. Exportera rapporten vid inspektion.", to: "/egenkontroll-restaurang" },
] as const;

const PRICE_FAQ = [
  { q: "Vad kostar Restaurangboken?", a: "849 kr per månad exklusive moms (1 061,25 kr inklusive moms) per abonnemang. Upp till tre verksamhetsställen och obegränsat antal anställda ingår." },
  { q: "Hur fungerar den första gratis månaden?", a: "De första 30 dagarna är gratis. Därefter debiteras 849 kr/mån exkl. moms. Ingen uppstartsavgift och ingen bindningstid." },
  { q: "Ingår egenkontrollen eller är det ett tillägg?", a: "Egenkontrollen ingår i samma pris som schemat och personalliggaren. Egna kontrollpunkter, signering, avvikelser och PDF-rapport ingår utan extra avgift." },
  { q: "Har jag flera caféer eller restauranger?", a: "Upp till tre verksamhetsställen ingår i samma abonnemang. Varje ställe får egen personalliggare, eget schema och egen QR-kod. Fler än tre kräver ett nytt abonnemang." },
  { q: "Kostar fler anställda eller appen extra?", a: "Nej. Antalet anställda är obegränsat och både appen och webben ingår. Använd de mobiler, surfplattor och datorer ni redan har." },
  { q: "Kan jag välja vilka funktioner vi använder?", a: "Ja. Du väljer aktiva funktioner under Inställningar → Funktioner. Att stänga av exempelvis schemat ändrar inte månadspriset." },
];

export function LoggenPris() {
  return (
    <div className="theme-loggen min-h-screen flex flex-col bg-background text-foreground pb-10">
      <LoggenHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 md:py-14 space-y-10 md:space-y-16">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 md:items-start">
            <div className="min-w-0">
              <h1 className="text-2xl md:text-4xl font-semibold leading-tight">Pris och paketering</h1>
              <p className="mt-4 text-base md:text-lg leading-relaxed text-muted-foreground">
                Ett paket, ett pris. Schemaläggning, personalliggare och egenkontroll för livsmedel
                ingår för 849 kr/mån exkl. moms. Upp till tre verksamhetsställen, obegränsat antal
                anställda och ingen bindningstid.
              </p>
              <figure className="mt-6">
                <img src={heroAsset.url} alt="Restaurangboken i mobilen: QR-incheckning och dagens egenkontroll" width={1600} height={900} loading="eager" className="w-full aspect-video rounded-lg border border-border object-cover" />
              </figure>
            </div>
            <div className="min-w-0 rounded-lg border-2 border-primary/30 bg-primary/5 p-5 sm:p-6">
              <p className="text-sm font-semibold text-primary">Restaurangboken Komplett</p>
              <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-3xl md:text-4xl font-bold">849 kr</span>
                <span className="text-sm text-muted-foreground">/mån</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">per abonnemang · exkl. moms (1 061,25 kr inkl. moms)</p>
              <p className="mt-3 text-sm font-semibold text-primary">Första månaden gratis</p>
              <ul className="mt-5 space-y-2">
                {["Schemaläggning och OB-timmar", "Personalliggare med QR-incheckning", "Egenkontroll för livsmedel med signering och PDF", "Upp till tre verksamhetsställen", "Obegränsat antal anställda", "App och webb ingår", "Tidrapporter och löneunderlag", "Support via e-post"].map(text => (
                  <li key={text} className="flex items-start gap-2 text-sm"><MarketingCheck className="bg-primary text-primary-foreground" /><span>{text}</span></li>
                ))}
              </ul>
              <div className="mt-6"><CtaPill to="/login">Prova gratis i 30 dagar</CtaPill></div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">Därefter 849 kr/mån exkl. moms. Månadsvis debitering, ingen bindningstid.</p>
              <a href={RESTAURANT_MANUAL_PATH} target="_blank" rel="noopener" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"><BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />Läs användarhandboken</a>
            </div>
          </div>

          <section>
            <h2 className="text-lg md:text-xl font-semibold">Det här ingår i priset</h2>
            <p className="mt-2 text-muted-foreground">Alla tre delar ingår från första dagen. Inga separata tillägg behövs.</p>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {PRICE_FEATURES.map(feature => (
                <div key={feature.title} className="rounded-lg border border-border bg-card p-5">
                  <MarketingCheck size="md" className="bg-primary text-primary-foreground" />
                  <h3 className="mt-3 font-semibold">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.text}</p>
                  <Link to={feature.to} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">Läs mer<ArrowRight className="h-4 w-4" aria-hidden="true" /><span className="sr-only"> om {feature.title}</span></Link>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12">
            <section>
              <h2 className="text-lg md:text-xl font-semibold">Det här betalar du aldrig för</h2>
              <div className="mt-6 grid sm:grid-cols-2 gap-3">
                {["Uppstarts- eller installationsavgift", "Licens per anställd", "Separata tillägg för schema eller egenkontroll", "Avgift för appen", "Extra hårdvara eller kortläsare", "Extra avgift för rapportexport"].map(text => (
                  <div key={text} className="flex items-start gap-2 rounded-lg border border-border bg-card p-3 text-sm">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" /><span className="text-muted-foreground">{text}</span>
                  </div>
                ))}
              </div>
            </section>
            <section>
              <h2 className="text-lg md:text-xl font-semibold">Ett abonnemang, upp till tre ställen</h2>
              <p className="mt-6 leading-relaxed text-muted-foreground">Varje restaurang eller café får egen personalliggare, eget schema, egenkontroll och egen QR-kod. Du hanterar allt från samma inloggning.</p>
              <p className="mt-3 leading-relaxed text-muted-foreground">Ställe två och tre ingår i samma abonnemang och följer dess aktivering och avslut. Behöver du fler än tre ställen startar du ett nytt abonnemang.</p>
              <Link to="/kontakt" className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">Fråga oss om abonnemanget →</Link>
            </section>
          </div>

          <section>
            <h2 className="text-lg md:text-xl font-semibold">Vanliga frågor om priset</h2>
            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {PRICE_FAQ.map(faq => (
                <div key={faq.q} className="rounded-lg border border-border bg-card p-4">
                  <h3 className="font-semibold">{faq.q}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="border-t border-border pt-6">
            <h2 className="text-lg md:text-xl font-semibold">Kom igång med Restaurangboken</h2>
            <p className="mt-2 text-muted-foreground">Skapa verksamheten och lägg till personalen. Schema, personalliggare och egenkontroll ingår – första månaden är gratis.</p>
            <div className="mt-4 flex flex-wrap items-center gap-4"><CtaPill to="/login">Prova gratis i 30 dagar</CtaPill><Link to="/funktion" className="text-sm font-semibold text-primary hover:underline">Se hur tjänsten fungerar →</Link></div>
          </section>
        </div>
      </main>
      <LoggenFooter />
    </div>
  );
}

export function LoggenOmOss() {
  return (
    <div className="theme-loggen min-h-screen bg-background text-foreground pb-10">
      <LoggenHeader />
      <main className="mx-auto max-w-4xl px-4 space-y-10">
        <section className="pt-4">
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-[1.15]">
            Schema, tid och personalliggare – samlat för café och restaurang
          </h1>
          <p className="mt-4 text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed">
            restaurangboken.se är en svensk tjänst för caféer och restauranger. Vi samlar schemaläggningen,
            stämpelklockan och personalliggaren på ett ställe, så att du slipper hålla ihop tre olika system.
            Personalen ser sitt schema i mobilen, stämplar in med QR-kod och hamnar automatiskt i personalliggaren.
          </p>
          <div className="mt-6"><Cta>Starta din verksamhet</Cta></div>
        </section>

        <section>
          <h2 className="text-xl md:text-2xl font-semibold">Så tänker vi</h2>
          <ul className="mt-4 space-y-3">
            <Check><strong>Schemat först</strong> – lägg veckans pass i veckovyn, personalen ser sitt schema direkt i mobilen.</Check>
            <Check><strong>Fem sekunder vid disken</strong> – personalen stämplar in med QR-koden i mobilen eller på en iPad i lokalen.</Check>
            <Check><strong>Uppföljning utan räknande</strong> – jämför schemalagd tid med faktiskt arbetad tid per anställd.</Check>
            <Check><strong>Kontroll utan inloggning</strong> – kommer Skatteverket på besök visar du personalliggaren direkt på plats.</Check>
            <Check><strong>Ett pris, inga överraskningar</strong> – första månaden gratis, därefter 849 kr/mån exkl. moms för upp till tre verksamhetsställen, med obegränsat antal anställda.</Check>
          </ul>
        </section>

        <section className="grid md:grid-cols-2 gap-8">
          <div>
            <h2 className="text-xl md:text-2xl font-semibold">Varför vi byggde restaurangboken.se</h2>
            <p className="mt-3 text-muted-foreground leading-relaxed">
              Caféer och restauranger behöver en personalliggare för att följa lagen, men de flesta behöver också
              schema och tidrapportering. Vi såg ett behov av en enda enkel tjänst som går att starta direkt, som
              fungerar på de mobiler och surfplattor som redan finns i lokalen, och som alltid håller verksamheten
              redo för oanmäld kontroll.
            </p>
          </div>
          <div>
            <h2 className="text-xl md:text-2xl font-semibold">Enkelhet med tydliga krav</h2>
            <p className="mt-3 text-muted-foreground leading-relaxed">
              Enkelhet betyder inte att viktig information tas bort. Personal ska registreras korrekt med namn och
              personnummer, ägaren ska se aktuell närvaro och historiken ska kunna lämnas till Skatteverket.
              Incheckningen finns på 22 språk så att alla i köket och vid disken kan använda den.
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-6 md:p-8">
          <h2 className="text-xl md:text-2xl font-semibold">Vilka vi är</h2>
          <p className="mt-3 text-muted-foreground leading-relaxed">
            restaurangboken.se drivs av Valverick AB i Sverige. Vi är ett litet team som bygger, svarar i supporten
            och pratar direkt med kunderna – hör av dig, du får svar av någon som kan produkten.
          </p>
          <div className="mt-6 space-y-1.5 text-muted-foreground">
            <p className="font-medium text-foreground">Valverick AB</p>
            <p>Org.nr 559573-1869</p>
            <a href="mailto:info@restaurangboken.se" className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors">
              <Mail className="h-4 w-4" />
              info@restaurangboken.se
            </a>
          </div>
          <div className="mt-6"><Cta>Kom igång nu</Cta></div>
        </section>
      </main>
      <LoggenFooter />
    </div>
  );
}
