export { loggenFunktionHead, loggenPrisHead, loggenOmOssHead } from "@/lib/personalloggen-pages-head";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Store, QrCode, Smartphone, ShieldCheck, Languages, FileDown, Users, Clock, CalendarDays } from "lucide-react";
import { MarketingCheck } from "@/components/MarketingCheck";
import { Mail } from "lucide-react";
import { LoggenHeader, LoggenFooter } from "@/components/personalloggen/LoggenLayout";
import { SkatteverketSource } from "@/components/SkatteverketSource";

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

const INCLUDED = [
  { icon: CalendarDays, text: "Schemaläggning med veckovy" },
  { icon: Clock, text: "Tiduppföljning per anställd" },
  { icon: Users, text: "Obegränsat antal anställda" },
  { icon: Smartphone, text: "Webb + app" },
  { icon: QrCode, text: "QR-incheckning" },
  { icon: Languages, text: "22 språk" },
  { icon: FileDown, text: "Export vid kontroll" },
  { icon: ShieldCheck, text: "Live-vy över närvaro" },
];

export function LoggenPris() {
  return (
    <div className="theme-loggen min-h-screen bg-background text-foreground pb-10">
      <LoggenHeader />
      <main className="mx-auto max-w-5xl px-4 space-y-10">
        <section className="pt-4">
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-[1.15]">
            Pris för personalliggare, stämpelklocka och schema
          </h1>
          <p className="mt-3 text-base md:text-lg text-muted-foreground">
            Första månaden gratis, inga startavgifter, ingen hårdvara och ingen bindningstid.
          </p>
        </section>

        <section className="rounded-xl border border-border bg-card p-6 max-w-xl">
          <p className="text-sm font-semibold text-primary">restaurangboken.se</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="text-5xl font-semibold">849 kr</span>
            <span className="text-lg">/mån per verksamhet</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Exkl. moms (1 061,25 kr inkl. moms) · Ingen bindningstid</p>
          <p className="mt-1 text-sm text-muted-foreground">Upp till tre verksamhetsställen ingår – varje ställe får egen personalliggare och QR-kod.</p>
          <p className="mt-1 text-sm font-semibold text-primary">Första månaden gratis – därefter debiteras månadspriset</p>
          <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {INCLUDED.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2.5 text-sm">
                <Icon className="h-5 w-5 shrink-0 text-primary" /> {text}
              </li>
            ))}
          </ul>
          <div className="mt-6"><Cta>Kom igång</Cta></div>
        </section>

        <section>
          <h2 className="text-xl md:text-2xl font-semibold">Varför restaurangboken.se?</h2>
          <ul className="mt-4 space-y-3">
            <Check>Samma pris oavsett hur många som jobbar.</Check>
            <Check>Schema, tiduppföljning och personalliggare i samma tjänst.</Check>
            <Check>Säg upp när du vill – betalar bara för aktiva verksamheter.</Check>
            <Check>Fungerar på datorn, iPaden eller mobilen du redan har.</Check>
            <Check>Möter Skatteverkets krav på personalliggare i restaurangbranschen.</Check>
          </ul>
        </section>

        <section className="max-w-3xl space-y-4 leading-relaxed">
          <h2 className="text-xl md:text-2xl font-semibold">Vad betalar du för?</h2>
          <p className="text-muted-foreground">Abonnemanget gäller en verksamhet med upp till tre verksamhetsställen och samlar planering av personalens pass, registrering av faktisk närvaro och uppföljning av arbetade timmar. Du behöver inte köpa separata abonnemang för stämpelklocka och schema. Schemaläggning är på som standard, men kan stängas av om verksamheten enbart vill använda personalliggare och tidrapportering. Det ändrar inte månadspriset. Appen och webbläsaren använder samma verksamhet, så ansvarig kan planera vid datorn medan personalen checkar in på mobilen.</p>
          <p className="text-muted-foreground">Första månaden är gratis utan startavgift. Den gratis perioden är 30 dagar; därefter debiteras abonnemangets månadspris. Beloppet ovan är exklusive moms och priset inklusive moms visas också, så att du kan jämföra kostnaden på samma grund som andra erbjudanden. Har du flera caféer eller restauranger ingår upp till tre verksamhetsställen i samma abonnemang, var och ett med egen personalliggare, eget schema och egen QR-kod. Först vid ett fjärde ställe behövs ett nytt abonnemang.</p>
          <h2 className="text-xl md:text-2xl font-semibold">Jämför hela lösningen, inte bara månadspriset</h2>
          <p className="text-muted-foreground">När du jämför en digital personalliggare med andra alternativ bör du kontrollera om priset räknas per anställd eller per verksamhet, om schema och tidrapportering ingår och om en särskild terminal måste köpas. Kontrollera också eventuell startavgift, bindningstid och kostnad för export. Vi anger inga konkurrentpriser här eftersom de kan ändras och olika paket kan ha olika innehåll. Jämför aktuella offerter med samma antal arbetsställen och samma funktioner.</p>
          <p className="text-muted-foreground">En pappersliggare och ett manuellt schema kan fungera i vissa verksamheter men kräver en annan daglig rutin. Restaurangbokens digitala upplägg är till för att samla närvaro och planering samt förenkla granskningen före löneunderlaget. Tidrapportering är inte samma sak som automatisk löneberäkning eller en juridisk garanti. Prova att lägga ett pass, registrera arbetad tid och granska uppgifterna innan du väljer hur ni ska arbeta.</p>
          <p><Link to="/funktion" className="text-primary underline">Se hur tjänsten fungerar</Link> · <Link to="/kontakt" className="text-primary underline">Fråga oss om abonnemanget</Link></p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl md:text-2xl font-semibold">Vanliga frågor om priset</h2>
          <div>
            <h3 className="font-semibold">Har ni bindningstid?</h3>
            <p className="text-muted-foreground">Nej. Du kan avsluta verksamheten när du vill.</p>
          </div>
          <div>
            <h3 className="font-semibold">Har jag flera caféer eller restauranger?</h3>
            <p className="text-muted-foreground">Upp till tre verksamhetsställen ingår i samma abonnemang för 849 kr/mån. Varje ställe får egen personalliggare och QR-kod, och allt hanteras från samma inloggning. Behöver du fler än tre startar du ett nytt abonnemang.</p>
          </div>
          <div>
            <h3 className="font-semibold">Behöver jag köpa utrustning?</h3>
            <p className="text-muted-foreground">Nej. Det räcker med en dator, iPad eller personalens egna mobiler.</p>
          </div>
        </section>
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
