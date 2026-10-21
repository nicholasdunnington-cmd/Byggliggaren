import { Link } from "@tanstack/react-router";
import { ArrowRight, Store, QrCode, Smartphone, ShieldCheck, Languages, FileDown, Users, Clock } from "lucide-react";
import { MarketingCheck } from "@/components/MarketingCheck";
import { Mail } from "lucide-react";
import { PizzaHeader, PizzaFooter } from "@/components/pizza/PizzaLanding";

const SITE = "https://pizzaregistret.se";

function makeHead(path: string, title: string, desc: string) {
  return {
    meta: [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE}${path}` },
      { property: "og:site_name", content: "Pizzaregistret" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: `${SITE}/pizza-og.jpg` },
      { name: "twitter:image", content: `${SITE}/pizza-og.jpg` },
    ],
    links: [{ rel: "canonical", href: `${SITE}${path}` }],
  };
}

export const pizzaFunktionHead = makeHead(
  "/funktion",
  "Så fungerar personalliggare för pizzeria | Pizzaregistret",
  "Så fungerar Pizzaregistret: skapa verksamhet, sätt upp QR-koden, personalen checkar in på datorn eller mobilen. Redo för Skatteverkets kontroll.",
);

const PRIS_FAQ = [
  { q: "Har ni bindningstid?", a: "Nej. Du kan avsluta verksamheten när du vill." },
  { q: "Har jag flera pizzerior?", a: "Varje verksamhet kostar 299 kr/mån. Allt hanteras från samma inloggning." },
  { q: "Behöver jag köpa utrustning?", a: "Nej. Det räcker med en dator, iPad eller personalens egna mobiler." },
];

export const pizzaPrisHead = {
  ...makeHead(
    "/pris",
    "Pris personalliggare pizzeria – 299 kr/mån | Pizzaregistret",
    "Pizzaregistret kostar 299 kr/mån per verksamhet exkl. moms. Första månaden gratis, obegränsat antal anställda, 22 språk och ingen bindningstid.",
  ),
  scripts: [{ type: "application/ld+json", children: JSON.stringify({
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: PRIS_FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  }) }],
};

function Cta({ children = "Kom igång" }: { children?: React.ReactNode }) {
  return (
    <Link
      to="/login"
      className="inline-flex items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground px-6 py-3 text-base font-semibold hover:opacity-90"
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
  { icon: Store, title: "1. Skapa din verksamhet", text: "Fyll i pizzerians namn, adress och organisationsnummer. Klart på några minuter." },
  { icon: QrCode, title: "2. Sätt upp QR-koden", text: "Skriv ut skylten och sätt den vid personalingången eller disken." },
  { icon: Smartphone, title: "3. Personalen checkar in", text: "På datorn eller iPaden i restaurangen, eller med egen mobil. Ingen app krävs." },
  { icon: ShieldCheck, title: "4. Redo för kontroll", text: "Visa direkt vem som är på plats och exportera personalliggaren när Skatteverket kommer." },
];

export function PizzaFunktion() {
  return (
    <div className="theme-pizza min-h-screen bg-background text-foreground pb-10">
      <PizzaHeader />
      <main className="mx-auto max-w-5xl px-4 space-y-10">
        <section className="pt-4">
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight leading-[1.1]">
            Så fungerar personalliggaren för pizzerior
          </h1>
          <p className="mt-3 text-base md:text-lg text-muted-foreground max-w-2xl">
            Fyra enkla steg – sedan sköter sig personalliggaren själv. Personalen checkar in på datorn i restaurangen
            eller med egen mobil.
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
          <h2 className="text-xl md:text-2xl font-semibold">Allt du behöver i pizzerian</h2>
          <ul className="mt-4 space-y-3">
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
            Restauranger och pizzerior ska föra personalliggare. Alla som arbetar ska registreras med namn,
            personnummer och tid när passet börjar och slutar. Med Pizzaregistret sker det med ett klick – och du
            är alltid redo för oanmäld kontroll.
          </p>
        </section>

        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-xl font-semibold">Kom igång idag</h2>
          <p className="mt-1 text-muted-foreground">299 kr/mån per verksamhet · ingen bindningstid</p>
          <div className="mt-4"><Cta /></div>
        </div>
      </main>
      <PizzaFooter />
    </div>
  );
}

const INCLUDED = [
  { icon: Users, text: "Obegränsat antal anställda" },
  { icon: Smartphone, text: "Webb + app" },
  { icon: QrCode, text: "QR-incheckning" },
  { icon: Languages, text: "22 språk" },
  { icon: FileDown, text: "Export vid kontroll" },
  { icon: Clock, text: "Live-vy över närvaro" },
];

export function PizzaPris() {
  return (
    <div className="theme-pizza min-h-screen bg-background text-foreground pb-10">
      <PizzaHeader />
      <main className="mx-auto max-w-5xl px-4 space-y-10">
        <section className="pt-4">
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight leading-[1.1]">
            Ett fast pris per pizzeria
          </h1>
          <p className="mt-3 text-base md:text-lg text-muted-foreground">
            Första månaden gratis, inga startavgifter, ingen hårdvara och ingen bindningstid.
          </p>
        </section>

        <section className="rounded-xl border border-border bg-card p-6 max-w-xl">
          <p className="text-sm font-semibold text-primary">Pizzaregistret</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="text-5xl font-bold">299 kr</span>
            <span className="text-lg">/mån per verksamhet</span>
          </p>
          <p className="mt-1 text-sm text-muted-foreground">Exkl. moms (373,75 kr inkl. moms) · Ingen bindningstid</p>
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
          <h2 className="text-xl md:text-2xl font-semibold">Varför Pizzaregistret?</h2>
          <ul className="mt-4 space-y-3">
            <Check>Samma pris oavsett hur många som jobbar.</Check>
            <Check>Säg upp när du vill – betalar bara för aktiva verksamheter.</Check>
            <Check>Fungerar på datorn, iPaden eller mobilen du redan har.</Check>
            <Check>Möter Skatteverkets krav på personalliggare i restaurangbranschen.</Check>
          </ul>
        </section>

        <section className="overflow-x-auto">
          <h2 className="text-xl md:text-2xl font-semibold">Pris och vad som ingår</h2>
          <table className="mt-3 w-full max-w-xl text-sm border border-border">
            <tbody>
              <tr><th scope="row" className="p-2 text-left border-b border-border">Pris</th><td className="p-2 border-b border-border">299 kr/mån per verksamhet exkl. moms</td></tr>
              <tr><th scope="row" className="p-2 text-left border-b border-border">Första månaden</th><td className="p-2 border-b border-border">Gratis</td></tr>
              {INCLUDED.map(({ text }) => <tr key={text}><th scope="row" className="p-2 text-left border-b border-border">Ingår</th><td className="p-2 border-b border-border">{text}</td></tr>)}
            </tbody>
          </table>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl md:text-2xl font-semibold">Vanliga frågor om priset</h2>
          {PRIS_FAQ.map((f) => (
            <div key={f.q}>
              <h3 className="font-semibold">{f.q}</h3>
              <p className="text-muted-foreground">{f.a}</p>
            </div>
          ))}
          <p className="text-sm"><Link to="/guider/$slug" params={{ slug: "kontrollavgift-personalliggare" }} className="text-primary underline">Läs om kontrollavgift för personalliggare</Link></p>
        </section>
      </main>
      <PizzaFooter />
    </div>
  );
}

export const pizzaOmOssHead = (() => {
  const h = makeHead(
    "/om-oss",
    "Om Pizzaregistret – personalliggare för pizzerior",
    "Pizzaregistret är en svensk personalliggare byggd för pizzerior. Första månaden gratis, därefter 299 kr/mån exkl. moms, webb och app ingår.",
  );
  return {
    ...h,
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Valverick AB",
          alternateName: "Pizzaregistret",
          url: "https://pizzaregistret.se",
          email: "info@pizzaregistret.se",
          description: "Svensk molnbaserad personalliggare för pizzerior.",
        }),
      },
    ],
  };
})();

export function PizzaOmOss() {
  return (
    <div className="theme-pizza min-h-screen bg-background text-foreground pb-10">
      <PizzaHeader />
      <main className="mx-auto max-w-4xl px-4 space-y-10">
        <section className="pt-4">
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight leading-[1.1]">
            Personalliggaren som är byggd för pizzerior
          </h1>
          <p className="mt-4 text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed">
            Pizzaregistret är en svensk personalliggare för pizzerior. Vi bygger tjänsten för dem som faktiskt står
            i restaurangen – inte för konsulter eller stora kedjor med egna IT-avdelningar. Alla som arbetar ska
            registreras när passet börjar och slutar, och med Pizzaregistret sker det automatiskt när personalen
            checkar in med QR-kod.
          </p>
          <div className="mt-6"><Cta>Starta din verksamhet</Cta></div>
        </section>

        <section>
          <h2 className="text-xl md:text-2xl font-semibold">Så tänker vi</h2>
          <ul className="mt-4 space-y-3">
            <Check><strong>Fem sekunder vid disken</strong> – personalen skannar QR-koden i mobilen eller stämplar in på en iPad i lokalen, klart.</Check>
            <Check><strong>Uppsatt på några minuter</strong> – skapa verksamheten, skriv ut QR-skylten, kör.</Check>
            <Check><strong>Kontroll utan inloggning</strong> – kommer Skatteverket på besök visar du liggaren direkt på plats.</Check>
            <Check><strong>Ett pris, inga överraskningar</strong> – första månaden gratis, därefter 299 kr/mån exkl. moms per pizzeria, med obegränsat antal anställda.</Check>
          </ul>
        </section>

        <section className="grid md:grid-cols-2 gap-8">
          <div>
            <h2 className="text-xl md:text-2xl font-semibold">Varför vi byggde Pizzaregistret</h2>
            <p className="mt-3 text-muted-foreground leading-relaxed">
              Många pizzerior behöver en personalliggare för att följa lagen, men inte ett stort verksamhetssystem
              med långa avtal och dyr hårdvara. Vi såg ett behov av ett enklare alternativ: en tjänst som går att
              starta direkt, som fungerar på de mobiler och surfplattor som redan finns i lokalen, och som alltid
              håller pizzerian redo för oanmäld kontroll.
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
            Pizzaregistret drivs av Valverick AB i Sverige. Vi är ett litet team som bygger, svarar i supporten och
            pratar direkt med kunderna – hör av dig, du får svar av någon som kan produkten.
          </p>
          <div className="mt-6 space-y-1.5 text-muted-foreground">
            <p className="font-medium text-foreground">Valverick AB</p>
            <p>Org.nr 559573-1869</p>
            <a href="mailto:info@pizzaregistret.se" className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors">
              <Mail className="h-4 w-4" />
              info@pizzaregistret.se
            </a>
          </div>
          <div className="mt-6"><Cta>Kom igång nu</Cta></div>
        </section>
      </main>
      <PizzaFooter />
    </div>
  );
}
