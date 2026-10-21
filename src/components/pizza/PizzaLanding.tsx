import type * as React from "react";
import { NavMenu } from "@/components/NavMenu";
import { Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { ArrowRight, BookOpen, LogIn, Store, Smartphone, QrCode, Languages, ShieldCheck, Star } from "lucide-react";
import logo from "@/assets/pizza-logo.webp";
import hero from "@/assets/pizza-hero.webp";
import { ProjectCounter } from "@/components/ProjectCounter";
import { SwedishCityTicker } from "@/components/SwedishCityTicker";
import { MarketingCheck } from "@/components/MarketingCheck";
import { InstallAppButton } from "@/components/InstallAppButton";
import { PizzaReadMore } from "@/components/pizza/PizzaArticlePage";

const BENEFITS = [
  ["Enkel och smidig", "sköt personalliggaren i webbläsaren eller appen."],
  ["App eller webb", "använd den kostnadsfria appen eller tjänsten direkt i webbläsaren på en iPad liggande i lokalen, båda ingår i priset."],
  ["Obegränsat antal personer", "ett fast pris per pizzeria."],
  ["22 språk", "alla ska kunna använda vår tjänst."],
  ["Underlag för lön", "in- och utcheckningarna ger en färdig tidrapport per anställd som kan användas som underlag för lönen."],
];

const INCLUDED = [
  { icon: Store, text: "Obegränsat antal anställda" },
  { icon: Smartphone, text: "Webb + app" },
  { icon: QrCode, text: "QR-incheckning" },
  { icon: Languages, text: "22 språk" },
  { icon: ShieldCheck, text: "Redo för oanmäld kontroll" },
  { icon: Star, text: "Export vid kontroll" },
];

type PizzaFaq = { q: string; a: string; node?: React.ReactNode };

const PIZZA_FAQ: PizzaFaq[] = [
  { q: "Måste en pizzeria ha personalliggare?", a: "Ja. Restauranger och pizzerior omfattas av kravet på personalliggare enligt skatteförfarandelagen. Alla som arbetar i verksamheten – ägare, anställda, extrapersonal och familjemedlemmar – ska registreras när de börjar och slutar sitt arbetspass." },
  { q: "Vad ska stå i personalliggaren på en pizzeria?", a: "Verksamhetens organisationsnummer, namn och personnummer för alla som arbetar samt tidpunkt när varje arbetspass börjar och slutar. Med Pizzaregistret registreras detta automatiskt när personalen checkar in och ut." },
  { q: "Vad händer om Skatteverket gör ett oanmält kontrollbesök?", a: "Skatteverket kan komma utan förvarning och jämföra personalliggaren med vilka som faktiskt är på plats. Saknas en korrekt personalliggare kan pizzerian få en kontrollavgift på 12 500 kr plus 2 500 kr per person som inte är registrerad. I Pizzaregistret visar du direkt vem som är incheckad och kan exportera liggaren." },
  { q: "Kan personalen checka in med egen mobil?", a: "Ja. Personalen skannar pizzerians QR-kod med mobilen och checkar in på några sekunder, utan att ladda ner någon app. Ni kan också ha en iPad eller dator vid disken där alla checkar in." },
  { q: "Fungerar personalliggaren för personal som inte pratar svenska?", a: "Ja. Incheckningen finns på 22 språk, så alla i köket och vid disken kan använda den utan problem." },
  { q: "Kan jag använda personalliggaren som underlag för lön?", a: "Ja. In- och utcheckningarna ger en tidrapport per anställd som du kan exportera och använda som underlag för lönen." },
  { q: "Hur mycket kostar elektronisk personalliggare för pizzeria?", a: "Första månaden är gratis. Därefter kostar det 299 kr/mån exkl. moms per pizzeria, med obegränsat antal anställda, app och webb ingår och ingen bindningstid." },
  { q: "Jag har flera pizzerior – hur fungerar det?", a: "Varje pizzeria läggs upp som en egen verksamhet med egen QR-kod. Du ser alla pizzerior i samma inloggning och kan visa varje enhet separat vid kontroll." },
  {
    q: "Vilket beställningssystem passar en pizzeria?",
    a: "Personalliggaren håller koll på vem som jobbar, men för att ta emot onlinebeställningar behöver pizzerian ett separat beställningssystem. Ett exempel är Saporio, som är byggt för pizzerior och låter gästerna beställa direkt från pizzerians egen webbplats utan provision till mellanhänder.",
    node: (
      <>
        Personalliggaren håller koll på vem som jobbar, men för att ta emot onlinebeställningar behöver pizzerian ett
        separat beställningssystem. Ett exempel är <a href="https://saporio.se/bestallningssystem-pizzeria/" className="underline text-primary">Saporio</a>,
        som är byggt för pizzerior och låter gästerna beställa direkt från pizzerians egen webbplats utan provision till
        mellanhänder.
      </>
    ),
  },
  { q: "Behöver jag köpa någon hårdvara?", a: "Nej. Det räcker med personalens mobiler eller en befintlig iPad, surfplatta eller dator. Inga ID06-brickor eller speciella terminaler behövs." },
];

export function PizzaLanding() {
  return (
    <div className="theme-pizza min-h-screen bg-background text-foreground pb-28 md:pb-10">
      <PizzaHeader />

      <main className="mx-auto max-w-5xl px-4 space-y-8">
        <div className="grid md:grid-cols-2 gap-6 md:gap-10 md:items-center">
          <div className="relative">
          <img
            src={hero}
            alt="Pizzabagare checkar in i den elektroniska personalliggaren på en iPad framför pizzaugnen"
            width={1280}
            height={720}
            fetchPriority="high"
            className="w-full aspect-[16/9] object-cover rounded-xl border border-border"
          />
          <div className="relative -mt-8 mx-3 md:mx-5 rounded-xl border border-border bg-card px-4 py-3 shadow-lg">
            <p className="flex flex-wrap items-center gap-x-1.5 text-sm md:text-base font-medium">
              <ShieldCheck className="h-5 w-5 shrink-0 text-primary" />
              Just nu hjälper vi <ProjectCounter label="verksamheter" /> att möta Skatteverkets krav
            </p>
            <div className="mt-1 text-sm"><SwedishCityTicker prefix="Vi är aktiva på pizzerior i" /></div>
          </div>
          </div>
          <div>
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight leading-[1.1]">
              Elektronisk personalliggare för pizzerior
            </h1>
            <p className="mt-3 text-base md:text-lg text-muted-foreground">
              Personalen checkar in på datorn i restaurangen eller med egen mobil – du är redo när Skatteverket knackar på.
            </p>
            <p className="mt-3 inline-flex rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
              Första månaden gratis – därefter 299 kr/mån
            </p>
            <div className="mt-4"><InstallAppButton variant="outline" label="Installera appen – gratis" /></div>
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

        <section id="pris" className="rounded-xl border border-border bg-card p-5 md:p-6">
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-4xl md:text-5xl font-bold">299 kr</span>
            <span className="text-base md:text-lg">/mån per verksamhet</span>
          </p>
          <p className="mt-1 text-sm font-semibold text-primary">Första månaden gratis – därefter debiteras månadspriset</p>
          <p className="mt-1 text-sm text-muted-foreground">Exkl. moms · Ingen bindningstid · Webb + app ingår</p>
        </section>

        <section id="ingar">
          <h2 className="text-lg md:text-xl font-semibold text-primary">Det här ingår i priset</h2>
          <ul className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-4">
            {INCLUDED.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2.5 text-sm">
                <Icon className="h-6 w-6 shrink-0 text-primary" /> {text}
              </li>
            ))}
          </ul>
        </section>
        <section className="space-y-3 text-base leading-relaxed">
          <h2 className="text-xl md:text-2xl font-semibold">Pizzeria personalliggare som möter Skatteverkets krav</h2>
          <p>
            Restauranger och pizzerior omfattas av kravet på personalliggare. Varje person som arbetar – ägare, anställda,
            extrapersonal och familjemedlemmar – ska registreras när passet börjar och slutar. Med Pizzaregistret blir det
            en elektronisk personalliggare för pizzeria som tar sekunder: personalen checkar in med QR-kod i mobilen eller
            direkt på en iPad vid disken.
          </p>
          <h2 className="text-xl md:text-2xl font-semibold pt-2">Pizza personalliggare – redo för oanmäld kontroll</h2>
          <p>
            Skatteverket kan komma på oanmält kontrollbesök. Då visar du direkt vem som är på plats och exporterar
            personalliggaren. Allt sparas säkert i molnet, inga papperslistor, inga ID06-brickor och ingen extra hårdvara.
          </p>
          <h2 className="text-xl md:text-2xl font-semibold pt-2">Personalliggare för pizzerior med flera enheter</h2>
          <p>
            Driver du flera pizzerior lägger du upp varje pizzeria som en egen verksamhet med egen QR-kod. Du ser
            personalliggaren för alla pizzerior i samma inloggning, och varje enhet kan visas separat vid kontroll.
            Pizzaregistret är byggt som personalliggare för pizzerior, pizzabagerier och pizza take away – från den lilla
            kvarterspizzerian till kedjor med många restauranger.
          </p>
          <h2 className="text-xl md:text-2xl font-semibold pt-2">Ett fast pris per pizzeria</h2>
          <p>
            299 kr/mån per verksamhet exkl. moms, med obegränsat antal personer, app och webb, 22 språk och ingen
            bindningstid. Första månaden är gratis – månadspriset debiteras först efter 30 dagar. Kom igång på några minuter.
          </p>
        </section>
        <section id="faq" className="space-y-3">
          <h2 className="text-xl md:text-2xl font-semibold">Vanliga frågor om personalliggare för pizzerior</h2>
          {PIZZA_FAQ.map((f) => (
            <details key={f.q} className="rounded-xl border border-border bg-card p-4">
              <summary className="cursor-pointer font-semibold">{f.q}</summary>
              <p className="mt-2 text-base text-muted-foreground leading-relaxed">{f.node ?? f.a}</p>
            </details>
          ))}
        </section>
        <PizzaReadMore />
      </main>

      <PizzaFooter />

      <Link
        to="/login"
        className="md:hidden fixed inset-x-3 bottom-3 z-40 flex items-center gap-4 rounded-2xl bg-primary text-primary-foreground px-4 py-3 shadow-lg"
      >
        <span className="h-11 w-11 rounded-full border-2 border-primary-foreground/80 flex items-center justify-center bg-card">
          <img src={logo} alt="" width={40} height={40} className="h-10 w-10 rounded-full" />
        </span>
        <span className="flex-1 leading-tight">
          <span className="block text-lg font-semibold">Kom igång</span>
          <span className="block text-sm opacity-90">Första månaden gratis · sedan 299 skr/verksamhet</span>
        </span>
        <ArrowRight className="h-6 w-6" />
      </Link>
    </div>
  );
}

const PIZZA_URL = "https://pizzaregistret.se/";
const PIZZA_TITLE = "Personalliggare pizzeria & pizzerior | Pizzaregistret";
const PIZZA_DESC =
  "Personalliggare för pizzeria, pizzerior och pizza – första månaden gratis, sedan 299 kr/mån. App eller iPad, obegränsat antal anställda, 22 språk.";

/** Head för pizzadomänerna – används bara när brand === "pizza". */
export const pizzaHead = {
  meta: [
    { title: PIZZA_TITLE },
    { name: "description", content: PIZZA_DESC },
    { property: "og:title", content: PIZZA_TITLE },
    { property: "og:description", content: PIZZA_DESC },
    { property: "og:type", content: "website" },
    { property: "og:url", content: PIZZA_URL },
    { property: "og:site_name", content: "Pizzaregistret" },
    { name: "twitter:card", content: "summary_large_image" },
    { property: "og:image", content: "https://pizzaregistret.se/pizza-og.jpg" },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: "Pizzaregistret – Personalliggaren för Pizzerior" },
    { name: "twitter:image", content: "https://pizzaregistret.se/pizza-og.jpg" },
  ],
  links: [{ rel: "canonical", href: PIZZA_URL }],
  scripts: [
    {
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "Pizzaregistret",
        url: PIZZA_URL,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, iOS, Android",
        description: PIZZA_DESC,
        keywords: "personalliggare pizzeria, pizzeria personalliggare, personalliggare pizzerior, personalliggare för pizzerior, pizza personalliggare, personalliggare pizza, elektronisk personalliggare pizzeria, elektronisk personalliggare pizzerior",
        offers: { "@type": "Offer", price: "299", priceCurrency: "SEK" },
        publisher: {
          "@type": "Organization",
          name: "Valverick AB",
          email: "info@pizzaregistret.se",
          address: { "@type": "PostalAddress", addressLocality: "Stockholm", addressCountry: "SE" },
        },
      }),
    },
    {
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: PIZZA_FAQ.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      }),
    },
  ],
};

export function PizzaHeader() {
  return (
    <header className="mx-auto max-w-5xl px-4 py-3 flex items-center justify-between gap-4">
        <Link to="/" aria-label="Pizzaregistret – startsida" className="flex items-center gap-2.5 min-w-0">
          <img src={logo} alt="Pizzaregistret" width={64} height={64} className="h-14 w-14 md:h-16 md:w-16 shrink-0" />
          <span className="text-sm md:text-lg font-semibold leading-tight text-primary">Personalliggaren för Pizzerior</span>
        </Link>
        <nav className="flex items-center gap-3 md:gap-4 text-sm md:text-base">
          <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold">
            Logga in <LogIn className="h-4 w-4" />
          </Link>
          <NavMenu items={[{ to: "/funktion", label: "Funktion" }, { to: "/pris", label: "Pris" }, { to: "/blogg", label: "Blogg" }]} />
        </nav>
      </header>
  );
}

export function PizzaFooter() {
  return (
      <footer className="mx-auto max-w-5xl px-4 mt-12 pt-6 border-t border-border text-sm text-muted-foreground space-y-2">
        <p className="inline-flex items-center gap-2">
          <Mail className="h-4 w-4" /> Kontakt:{" "}
          <a href="mailto:info@pizzaregistret.se" className="underline text-foreground">info@pizzaregistret.se</a>
        </p>
        <p>
          Besök gärna även våra systersajter{" "}
          <a href="https://byggliggaren.com" className="underline text-foreground">Byggliggaren</a> för byggbranschen och{" "}
          <a href="https://restaurangboken.se" className="underline text-foreground">Restaurangboken</a> för caféer och restauranger.
        </p>
        <p>Valverick AB · 559573-1869 · Stockholm, Sverige</p>
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <Link to="/om-oss" className="underline text-foreground">Om oss</Link>
          <Link to="/gdpr" className="underline text-foreground">GDPR</Link>
          <Link to="/terms" className="underline text-foreground">Användarvillkor</Link>
        </p>
      </footer>
  );
}
