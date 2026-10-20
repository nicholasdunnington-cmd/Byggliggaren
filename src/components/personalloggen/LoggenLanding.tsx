import type * as React from "react";
import { NavMenu } from "@/components/NavMenu";
import { Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import { ArrowRight, LogIn, Store, Smartphone, QrCode, Languages, ShieldCheck, Star, CalendarDays, Clock } from "lucide-react";
import iconAsset from "@/assets/personalloggen-icon.png.asset.json";
import heroAsset from "@/assets/personalloggen-hero.jpg.asset.json";
import { RestaurantBrand } from "@/components/personalloggen/RestaurantBrand";
import { MarketingCheck } from "@/components/MarketingCheck";
import { InstallAppButton } from "@/components/InstallAppButton";
import { restaurantShareMeta } from "@/lib/restaurant-share";
import { SkatteverketSource } from "@/components/SkatteverketSource";

const BENEFITS = [
  ["Schema och tid på ett ställe", "planera veckans pass och följ upp arbetstiden – i samma vy som personalliggaren."],
  ["Enkel och smidig", "sköt schemat och personalliggaren i webbläsaren eller appen."],
  ["App eller webb", "använd den kostnadsfria appen eller tjänsten direkt i webbläsaren på en iPad i lokalen, båda ingår i priset."],
  ["Obegränsat antal personer", "ett fast pris per verksamhet."],
  ["22 språk", "alla ska kunna använda tjänsten."],
  ["Underlag för lön", "schemat och in- och utcheckningarna ger en färdig tidrapport per anställd."],
];

const INCLUDED = [
  { icon: CalendarDays, text: "Schemaläggning med veckovy" },
  { icon: Clock, text: "Tiduppföljning per anställd" },
  { icon: QrCode, text: "QR-incheckning" },
  { icon: Store, text: "Obegränsat antal anställda" },
  { icon: Smartphone, text: "Webb + app" },
  { icon: Languages, text: "22 språk" },
  { icon: ShieldCheck, text: "Redo för oanmäld kontroll" },
  { icon: Star, text: "Export vid kontroll" },
];

type LoggenFaq = { q: string; a: string; node?: React.ReactNode };

const LOGGEN_FAQ: LoggenFaq[] = [
  { q: "Måste ett café eller en restaurang ha personalliggare?", a: "Restauranger och caféer omfattas normalt av kravet på personalliggare, men det finns undantag. De personer som är verksamma och omfattas av reglerna ska registreras när arbetspasset börjar och slutar. Kontrollera vad som gäller för ditt företag hos Skatteverket." },
  { q: "Vad ingår i restaurangboken.se?", a: "Schemaläggning med veckovy, tiduppföljning per anställd och en elektronisk personalliggare som möter Skatteverkets krav. Personalen checkar in med QR-kod, och du ser både schema och närvaro i samma vy." },
  { q: "Vad händer om Skatteverket gör ett oanmält kontrollbesök?", a: "Skatteverket kan komma utan förvarning och jämföra personalliggaren med vilka som faktiskt är på plats. Saknas en korrekt personalliggare kan verksamheten få en kontrollavgift. I restaurangboken.se visar du direkt vem som är incheckad och kan exportera liggaren." },
  { q: "Fungerar restaurangboken.se som stämpelklocka?", a: "Ja. restaurangboken.se är en digital stämpelklocka: personalen stämplar in och ut med QR-kod i mobilen eller på en iPad vid disken. Varje instämpling registreras samtidigt i personalliggaren och jämförs med schemat, så du får arbetad tid per anställd utan separat stämpelklocka." },
  { q: "Hur fungerar schemaläggningen?", a: "Du lägger in personalens pass i en tydlig veckovy. Personalen ser sitt schema i mobilen, och när passet börjar checkar de in med QR-kod. Du kan enkelt jämföra schemalagd tid med faktiskt arbetad tid." },
  { q: "Kan personalen checka in med egen mobil?", a: "Ja. Personalen skannar verksamhetens QR-kod med mobilen och checkar in på några sekunder, utan att ladda ner någon app. Ni kan också ha en iPad eller dator vid disken där alla checkar in." },
  { q: "Fungerar tjänsten för personal som inte pratar svenska?", a: "Ja. Incheckningen finns på 22 språk, så alla i köket och vid disken kan använda den utan problem." },
  { q: "Kan jag använda tiduppföljningen som underlag för lön?", a: "Ja. Schemat och in- och utcheckningarna ger en tidrapport per anställd som du kan exportera och använda som underlag för lönen." },
  { q: "Jag har flera caféer eller restauranger – hur fungerar det?", a: "Varje enhet läggs upp som en egen verksamhet med eget schema och egen QR-kod. Du ser alla enheter i samma inloggning och kan visa varje enhet separat vid kontroll." },
  { q: "Behöver jag köpa någon hårdvara?", a: "Nej. Det räcker med personalens mobiler eller en befintlig iPad, surfplatta eller dator. Inga speciella terminaler behövs." },
];

export function LoggenLanding() {
  return (
    <div className="theme-loggen min-h-screen bg-background text-foreground pb-28 md:pb-10">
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
            </div>
          </div>
          <div>
            <h1 className="text-3xl md:text-4xl font-semibold leading-tight">
              Digital personalliggare och stämpelklocka för café och restaurang
            </h1>
            <p className="mt-3 text-lg font-medium">Personalen på plats. Tiderna i ordning.</p>
            <p className="mt-3 text-base md:text-lg text-muted-foreground">
              Planera scheman, följ upp arbetstid och hantera personalliggaren på ett och samma ställe – för caféer och fristående restauranger.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-6 py-3 text-base font-semibold hover:opacity-90"
              >
                Kom igång <ArrowRight className="h-5 w-5" />
              </Link>
              <InstallAppButton variant="outline" label="Installera appen – gratis" />
            </div>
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
            <span className="text-4xl md:text-5xl font-semibold">849 kr</span>
            <span className="text-base md:text-lg">/mån per verksamhet</span>
          </p>
          <p className="mt-1 text-sm font-semibold text-primary">Första månaden gratis – därefter debiteras månadspriset</p>
          <p className="mt-1 text-sm text-muted-foreground">Exkl. moms · Ingen bindningstid · Webb + app ingår</p>
          <Link to="/pris" className="mt-3 inline-block text-primary underline">Se priset och allt som ingår</Link>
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
          <h2 className="text-xl md:text-2xl font-semibold">Schemaläggning som håller i vardagen</h2>
          <p>
            I ett café eller en restaurang ändrar sig veckan snabbt. I restaurangboken.se lägger du in passen i en
            tydlig veckovy, personalen ser sitt schema i mobilen och du ser direkt vem som är på plats. När passet
            börjar checkar personalen in med QR-kod – schemat och närvaron hänger alltid ihop.
            {" "}<Link to="/schemalaggning-restaurang" className="text-primary underline">Läs om schemaläggning för restaurang.</Link>
          </p>
          <h2 className="text-xl md:text-2xl font-semibold pt-2">Digital stämpelklocka för café och restaurang</h2>
          <p>
            Ersätt den gamla stämpelklockan med mobilen. Personalen stämplar in och ut genom att skanna verksamhetens
            QR-kod – ingen extra hårdvara, inga stämpelkort och inga brickor. Instämplingen hamnar direkt i
            personalliggaren och i tidrapporten, och du ser i realtid vem som är på plats i köket, i kassan eller i
            serveringen. Glömmer någon att stämpla ut kan du rätta tiden i efterhand.
            {" "}<Link to="/stampelklocka-cafe" className="text-primary underline">Så fungerar stämpelklockan för café.</Link>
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
          </p>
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

      <Link
        to="/login"
        className="md:hidden fixed inset-x-3 bottom-3 z-40 flex items-center gap-4 rounded-2xl bg-primary text-primary-foreground px-4 py-3 shadow-lg"
      >
        <span className="h-11 w-11 rounded-xl border-2 border-primary-foreground/60 flex items-center justify-center bg-card">
          <img src={iconAsset.url} alt="" width={40} height={40} className="h-10 w-10 rounded-lg" />
        </span>
        <span className="flex-1 leading-tight">
          <span className="block text-lg font-semibold">Kom igång</span>
          <span className="block text-sm opacity-90">Prova första månaden gratis</span>
        </span>
        <ArrowRight className="h-6 w-6" />
      </Link>
    </div>
  );
}

const LOGGEN_URL = "https://restaurangboken.se/";
const LOGGEN_TITLE = "Restaurangboken | Stämpelklocka, schema & personalliggare";
const LOGGEN_DESC =
  "Digital stämpelklocka, schemaläggning och personalliggare för café och restaurang. Första månaden gratis, sedan 849 kr/mån. Möter Skatteverkets krav.";

/** Head för restaurangboken.se – används bara när brand === "personalloggen". */
export const loggenHead = {
  meta: [
    { title: LOGGEN_TITLE },
    { name: "description", content: LOGGEN_DESC },
    { property: "og:title", content: LOGGEN_TITLE },
    { property: "og:description", content: LOGGEN_DESC },
    { property: "og:type", content: "website" },
    { property: "og:url", content: LOGGEN_URL },
    { property: "og:site_name", content: "restaurangboken.se" },
    { name: "twitter:card", content: "summary_large_image" },
    ...restaurantShareMeta,
  ],
  links: [{ rel: "canonical", href: LOGGEN_URL }],
  scripts: [
    {
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "restaurangboken.se",
        url: LOGGEN_URL,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web, iOS, Android",
        description: LOGGEN_DESC,
        keywords: "stämpelklocka, digital stämpelklocka, stämpelklocka restaurang, stämpelklocka café, stämpelklocka app, schemaläggning, schemaläggning café, schemaläggning restaurang, tiduppföljning restaurang, personalliggare café, personalliggare restaurang, elektronisk personalliggare",
        offers: { "@type": "Offer", price: "849", priceCurrency: "SEK", url: "https://restaurangboken.se/pris", description: "Per månad och verksamhet, exklusive moms. Första månaden gratis." },
        publisher: {
          "@type": "Organization",
          name: "Valverick AB",
          email: "info@restaurangboken.se",
          address: { "@type": "PostalAddress", addressLocality: "Stockholm", addressCountry: "SE" },
        },
      }),
    },
    {
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: LOGGEN_FAQ.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      }),
    },
  ],
};

export function LoggenHeader() {
  return (
    <header className="bg-loggen-banner text-loggen-banner-foreground mb-6">
    <div className="mx-auto max-w-5xl px-4 min-h-16 py-3 flex items-center justify-between gap-3">
      <Link to="/" aria-label="restaurangboken.se – startsida" className="flex flex-1 items-center min-w-0">
        <RestaurantBrand />
      </Link>
      <nav className="flex shrink-0 items-center gap-2 md:gap-4 text-sm md:text-base">
        <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold">
          Logga in <LogIn className="h-4 w-4" />
        </Link>
        <NavMenu polished items={[{ to: "/funktion", label: "Funktion" }, { to: "/pris", label: "Pris" }, { to: "/blogg", label: "Blogg" }]} />
      </nav>
    </div>
    </header>
  );
}

export function LoggenFooter() {
  return (
    <footer className="mx-auto max-w-5xl px-4 mt-12 pt-6 border-t border-border text-sm text-muted-foreground space-y-2">
      <p className="inline-flex items-center gap-2">
        <Mail className="h-4 w-4" /> Kontakt:{" "}
        <a href="mailto:info@restaurangboken.se" className="underline text-foreground">info@restaurangboken.se</a>
      </p>
      <p>
        Besök gärna även våra systersajter{" "}
        <a href="https://byggliggaren.com" className="underline text-foreground">Byggliggaren</a> för byggbranschen och{" "}
        <a href="https://pizzaregistret.se" className="underline text-foreground">Pizzaregistret</a> för pizzerior.
      </p>
      <p>Valverick AB · 559573-1869 · Stockholm, Sverige</p>
      <p className="flex flex-wrap gap-x-4 gap-y-1">
        <Link to="/om-oss" className="underline text-foreground">Om oss</Link>
        <Link to="/gdpr" className="underline text-foreground">GDPR</Link>
        <Link to="/terms" className="underline text-foreground">Användarvillkor</Link>
        <Link to="/kontakt" className="underline text-foreground">Kontakt</Link>
        <a href="/sitemap.xml" className="underline text-foreground">Sitemap</a>
      </p>
      <nav aria-label="Restaurangbokens ämnessidor" className="flex flex-wrap gap-x-4 gap-y-2 pt-2">
        <Link to="/personalliggare-restaurang" className="underline text-foreground">Personalliggare för restaurang</Link>
        <Link to="/stampelklocka-cafe" className="underline text-foreground">Stämpelklocka för café</Link>
        <Link to="/schemalaggning-restaurang" className="underline text-foreground">Schemaläggning</Link>
      </nav>
    </footer>
  );
}
