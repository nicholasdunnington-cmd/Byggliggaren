import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, LogIn, Store, Smartphone, QrCode, Languages, ShieldCheck, Star } from "lucide-react";
import logo from "@/assets/pizza-logo.webp";
import hero from "@/assets/pizza-hero.webp";
import { ProjectCounter } from "@/components/ProjectCounter";
import { SwedishCityTicker } from "@/components/SwedishCityTicker";
import { MarketingCheck } from "@/components/MarketingCheck";

const BENEFITS = [
  ["Enkel och smidig", "sköt personalliggaren i webbläsaren eller appen."],
  ["App eller webb", "använd den kostnadsfria appen eller tjänsten direkt i webbläsaren på en iPad liggande i lokalen, båda ingår i priset."],
  ["Obegränsat antal personer", "ett fast pris per pizzeria."],
  ["22 språk", "alla ska kunna använda vår tjänst."],
];

const INCLUDED = [
  { icon: Store, text: "Obegränsat antal anställda" },
  { icon: Smartphone, text: "Webb + app" },
  { icon: QrCode, text: "QR-incheckning" },
  { icon: Languages, text: "22 språk" },
  { icon: ShieldCheck, text: "Redo för oanmäld kontroll" },
  { icon: Star, text: "Export vid kontroll" },
];

export function PizzaLanding() {
  return (
    <div className="theme-pizza min-h-screen bg-background text-foreground pb-28 md:pb-10">
      <header className="mx-auto max-w-5xl px-4 py-3 flex items-center justify-between gap-4">
        <Link to="/" aria-label="Pizzaregistret – startsida" className="flex items-center gap-2.5 min-w-0">
          <img src={logo} alt="Pizzaregistret" width={64} height={64} className="h-14 w-14 md:h-16 md:w-16 shrink-0" />
          <span className="text-sm md:text-lg font-semibold leading-tight text-primary">Personalliggare för Pizzeria</span>
        </Link>
        <nav className="flex items-center gap-4 md:gap-8 text-sm md:text-base">
          <a href="#ingar" className="hover:underline">Funktion</a>
          <a href="#pris" className="hover:underline">Pris</a>
          <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold">
            Logga in <LogIn className="h-4 w-4" />
          </Link>
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 space-y-8">
        <div className="grid md:grid-cols-2 gap-6 md:gap-10 md:items-center">
          <img
            src={hero}
            alt="Medarbetare checkar in med QR-kod vid entrén till en pizzeria"
            width={1280}
            height={720}
            fetchPriority="high"
            className="w-full aspect-[16/9] object-cover rounded-xl border border-border"
          />
          <div>
            <h1 className="text-3xl md:text-5xl font-bold tracking-tight leading-[1.1]">
              Personalliggare för pizzerior
            </h1>
            <p className="mt-3 text-base md:text-lg text-muted-foreground">
              Personalen checkar in med mobilen – du är redo när Skatteverket knackar på.
            </p>
            <div className="mt-4 inline-flex flex-wrap items-center gap-3 rounded-full bg-muted px-4 py-2 text-sm">
              <Star className="h-4 w-4 fill-brand-accent text-brand-accent" />
              <span className="inline-flex flex-wrap items-center gap-1">Just nu hjälper vi <ProjectCounter label="verksamheter" /> att möta Skatteverkets krav</span>
            </div>
            <div className="mt-2 pl-4"><SwedishCityTicker prefix="Vi är aktiva på pizzerior i" /></div>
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
          <p className="mt-1 text-sm text-muted-foreground">Exkl. moms · Ingen bindningstid · Webb + app ingår</p>
          <Link
            to="/login"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground py-3.5 text-lg font-semibold hover:opacity-90"
          >
            <span className="flex flex-col items-center leading-tight">
              <span className="inline-flex items-center gap-2">Kom igång <ArrowRight className="h-5 w-5" /></span>
              <span className="text-sm font-normal opacity-90">Ingen bindningstid · 299 skr/verksamhet</span>
            </span>
          </Link>
          <a href="/anvandarmanual.pdf" target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-2 text-sm underline">
            <BookOpen className="h-4 w-4" /> Läs hur det fungerar
          </a>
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
      </main>

      <Link
        to="/login"
        className="md:hidden fixed inset-x-3 bottom-3 z-40 flex items-center gap-4 rounded-2xl bg-primary text-primary-foreground px-4 py-3 shadow-lg"
      >
        <span className="h-11 w-11 rounded-full border-2 border-primary-foreground/80 flex items-center justify-center bg-card">
          <img src={logo} alt="" width={40} height={40} className="h-10 w-10 rounded-full" />
        </span>
        <span className="flex-1 leading-tight">
          <span className="block text-lg font-semibold">Kom igång</span>
          <span className="block text-sm opacity-90">Ingen bindningstid · 299 skr/verksamhet</span>
        </span>
        <ArrowRight className="h-6 w-6" />
      </Link>
    </div>
  );
}
