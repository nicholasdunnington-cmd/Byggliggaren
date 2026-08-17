import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, ShieldCheck, Zap, Wallet, FileText, HelpCircle } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { supabase } from "@/integrations/supabase/client";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";
import { SwedishCityTicker } from "@/components/SwedishCityTicker";
import { InstallAppButton } from "@/components/InstallAppButton";
import heroQrCheckin from "@/assets/hero-qr-checkin.webp";
import heroAppWebblasareAsset from "@/assets/hero-app-webblasare.png.asset.json";
import heroPersonalliggareUtanKrangelAsset from "@/assets/personalliggare-utan-krangel-hero.png.asset.json";
import heroAppWebblasareOptimized from "@/assets/hero-app-webblasare.webp";
import heroUtanKrangelOptimized from "@/assets/personalliggare-utan-krangel-hero.webp";


// Delade (stora) original används endast för og:image/schema – i vyn visas
// komprimerade webp-varianter så att sidan laddar snabbt.
const heroAppWebblasare = heroAppWebblasareAsset.url;
const heroPersonalliggareUtanKrangel = heroPersonalliggareUtanKrangelAsset.url;
const HERO_IMAGES: { src: string; alt: string; title?: string }[] = [
  {
    src: heroQrCheckin,
    alt: "Byggarbetare checkar in på byggarbetsplats via QR-kod med Byggliggaren",
    title: "Personalliggare för bygg – QR-incheckning på byggarbetsplats",
  },
  {
    src: heroAppWebblasareOptimized,
    alt: "Byggliggaren – enkel personalliggare i app eller webbläsare, visad på två mobiler bredvid hantverkare",
    title: "Digital personalliggare i app och webbläsare",
  },
  {
    src: heroUtanKrangelOptimized,
    alt: "Personalliggare utan krångel – byggarbetare visar Byggliggaren-appen med QR-incheckning på byggarbetsplats",
    title: "Personalliggare utan krångel – Byggliggaren app och webb",
  },
];




export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Digital Personalliggare för bygg | Byggliggaren.com" },
      {
        name: "description",
        content:
          "Den smidiga personalliggaren – i webbläsare eller app. App ingår kostnadsfritt i priset · fungerar direkt i webbläsaren. Uppfyller Skatteverkets krav, 249 kr/mån per projekt (exkl. moms). Redo för 2027.",
      },

      {
        name: "keywords",
        content:
          "elektronisk personalliggare, elektronisk liggare, digital liggare, elektronisk personalliggare bygg, elektronisk personalliggare, personalliggare bygg, personalliggare app, personalliggare i webbläsare, personalliggare app och webb, personalliggare byggarbetsplats, ID06, ID06 personalliggare, byggarbetsplatsregistrering, närvaroregistrering bygg, entreprenad personalliggare, mark och anläggning personalliggare, infrastrukturprojekt personalliggare, personalliggare app bygg, personalliggare bygg pris, bästa personalliggaren bygg, system för personalliggare bygg, personalliggare för entreprenörer, personalliggare små byggföretag, skatteverket personalliggare bygg, regler för personalliggare bygg, elektronisk personalliggare med ID06, digital närvaroregistrering bygg, personalliggare underentreprenörer, kontrollavgift personalliggare bygg, jämförelse personalliggare bygg, billig personalliggare bygg, enklaste personalliggaren bygg, personalliggare bygg Stockholm, personalliggare bygg Göteborg, personalliggare bygg Malmö, närvaroregistrering, digital byggadministration, byggarbetsplats registrering, incheckning byggarbetsplats, besökarsystem bygg, arbetsplatsregistrering bygg, personalliggare entreprenad, personalliggare mark anläggning, personalliggare infrastruktur",

      },

      { property: "og:title", content: "Byggliggaren – Den smidiga personalliggaren" },
      {
        property: "og:description",
        content:
          "Enkel elektronisk personalliggare för bygg. Använd i webbläsaren utan installation eller som app – app ingår kostnadsfritt i priset. 249 kr/mån per projekt (exkl. moms), redo för 2027.",
      },

      { property: "og:url", content: "https://byggliggaren.com/" },
      { property: "og:image", content: `https://byggliggaren.com${heroAppWebblasare}` },
      { property: "og:image:alt", content: "Byggliggaren – enkel personalliggare i app eller webbläsare" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: `https://byggliggaren.com${heroAppWebblasare}` },

    ],

    links: [
      { rel: "canonical", href: "https://byggliggaren.com/" },
      // Förhandsladda hjältebilden (LCP) så första intrycket kommer direkt.
      { rel: "preload", as: "image", href: heroQrCheckin},
      { rel: "preconnect", href: "https://www.googletagmanager.com" },
    ],

    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Byggliggaren",
          alternateName: ["Personalliggare.io", "Personalliggare"],
          url: "https://byggliggaren.com",
          sameAs: ["https://personalliggare.io"],
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web, iOS, Android",
          description:
            "Enkel elektronisk personalliggare för byggbranschen. Använd direkt i webbläsaren utan installation, eller installera som app på iOS/Android — app ingår kostnadsfritt i priset. Uppfyller Skatteverkets krav, incheckning via QR-kod i mobilen.",
          offers: {
            "@type": "Offer",
            price: "249",
            priceCurrency: "SEK",
            description: "249 kr per månad och projekt · webb och app ingår",
          },

        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "Vad är en elektronisk personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Elektronisk personalliggare är en närvarolista för byggarbetsplatser. Alla på plats checkar in och ut digitalt, och uppgifterna sparas så att Skatteverket kan kontrollera dem.",
              },
            },
            {
              "@type": "Question",
              name: "Är elektronisk personalliggare ett krav?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Ja. Skatteverket kräver elektronisk personalliggare på byggarbetsplatser där byggkostnaden överstiger fyra prisbasbelopp. Saknas liggaren tas kontrollavgift ut direkt på plats.",
              },
            },
            {
              "@type": "Question",
              name: "Vad kostar Byggliggaren?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "249 kr per månad och aktivt projekt. Obegränsat antal personer och företag ingår. Säg upp när du vill.",
              },
            },
            {
              "@type": "Question",
              name: "Behöver jag installera en app?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Nej. Byggliggaren är en webbaserad tjänst. Arbetarna checkar in genom att skanna en QR-kod med mobilen — ingen app behövs.",
              },
            },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "ImageObject",
          contentUrl: `https://byggliggaren.com${heroPersonalliggareUtanKrangel}`,
          url: `https://byggliggaren.com${heroPersonalliggareUtanKrangel}`,
          name: "Personalliggare utan krångel – Byggliggaren",
          caption:
            "Personalliggare för bygg – byggarbetare visar Byggliggaren-appen med QR-incheckning på byggarbetsplats. Elektronisk personalliggare i app och webbläsare som uppfyller Skatteverkets krav.",
          description:
            "Personalliggare utan krångel – Byggliggaren är en elektronisk personalliggare för byggbranschen. QR-incheckning i mobilen, fungerar i app och webbläsare, uppfyller Skatteverkets krav på elektronisk personalliggare.",
          keywords:
            "personalliggare, elektronisk personalliggare, elektronisk personalliggare, personalliggare bygg, personalliggare app, Byggliggaren",
          representativeOfPage: true,
          creditText: "Byggliggaren",
          creator: { "@type": "Organization", name: "Byggliggaren" },
          copyrightNotice: "© Byggliggaren",
          license: "https://byggliggaren.com/terms",
          acquireLicensePage: "https://byggliggaren.com/om-oss",
        }),
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  const navigate = useNavigate();
  // Vid retur från Google OAuth ligger tokens i URL-hashen (#access_token=...).
  // Initialt state MÅSTE vara identiskt på server och klient — annars slår
  // hydration fel (React #418). Läs hashen först i useEffect efter hydration.
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    let redirected = false;
    const hasOAuthHash = /[#&](access_token|code|error)=/.test(window.location.hash);
    if (hasOAuthHash) setRedirecting(true);

    const go = () => {
      if (redirected) return;
      redirected = true;
      // Hard replace så vi inte racear mot router.invalidate() från __root
      // eller mot Supabase's asynkrona parsing av hash-tokens efter Google OAuth.
      window.location.replace("/projekt");
    };
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setRedirecting(true);
        go();
      } else if (hasOAuthHash) {
        // Ge Supabase upp till 5 s att parsa hashen; annars visa landing igen.
        setTimeout(() => setRedirecting(false), 5000);
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) {
        setRedirecting(true);
        go();
      }
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  if (redirecting) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" aria-label="Loggar in…" />
      </div>
    );
  }

  return (

    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />

      <main className="flex-1 flex items-start md:items-center">
        <div className="mx-auto max-w-6xl w-full px-4 pt-2 pb-1 md:py-8 grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10 md:items-center">

          <div className="min-w-0">
            <div className="relative mb-2 w-full aspect-[16/9] rounded-lg border border-border overflow-hidden bg-muted">
              <HeroRotator />
              <div className="absolute bottom-2 right-2 flex flex-col items-end gap-1 bg-background/90 backdrop-blur-sm border border-border rounded-lg px-3 py-2 shadow-lg z-10">
                <ProjectCounter label="pågående projekt" />
                <SwedishCityTicker />
              </div>
            </div>

            <h1 className="text-[1.3rem] md:text-5xl font-bold tracking-tight leading-[1.15] whitespace-nowrap md:whitespace-normal">
              <span className="inline-block bg-highlight text-highlight-foreground px-2 md:px-3 py-0.5 md:py-1 rounded-md">Digital Personalliggare</span>{" "}
              för bygg
            </h1>

            <div className="mt-3 md:mt-4 rounded-xl border border-border bg-card px-4 py-3 shadow-sm">
              <p className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="text-2xl md:text-3xl font-bold text-brand-accent">249 kr</span>
                <span className="text-sm md:text-base font-semibold text-foreground">/mån per projekt</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground whitespace-nowrap">
                Exkl. moms <span className="text-muted-foreground/50">·</span> Ingen bindningstid{" "}
                <span className="text-muted-foreground/50">·</span> Webb + app ingår
              </p>
            </div>

            <ul className="mt-4 md:mt-5 space-y-3 text-base md:text-lg text-muted-foreground leading-snug">
              <Bullet>
                <strong className="font-semibold text-foreground">Enkel och smidig</strong> – sköt personalliggaren i webbläsaren eller appen.
              </Bullet>
              <Bullet>
                <strong className="font-semibold text-foreground">Appen ingår</strong> kostnadsfritt i priset och fungerar direkt i webbläsaren.
              </Bullet>
              <Bullet>
                <strong className="font-semibold text-foreground">Obegränsat antal</strong> personer och företag – ett fast pris per projekt.
              </Bullet>
              <Bullet>
                <strong className="font-semibold text-foreground">22 språk</strong> – bland annat polska, litauiska, tyska, engelska och ukrainska.
              </Bullet>
            </ul>


            <div className="mt-4 md:mt-5 flex flex-wrap gap-2">
              <CtaPill to="/krav" variant="outline" size="sm" leftIcon={<FileText className="h-3.5 w-3.5" />}>
                Vad kräver Skatteverket?
              </CtaPill>
              <CtaPill to="/behover-jag-personalliggare" variant="outline" size="sm" leftIcon={<HelpCircle className="h-3.5 w-3.5" />}>
                Behöver jag en personalliggare?
              </CtaPill>
            </div>

            <div className="mt-6 md:mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4">
              <CtaPill to="/login" variant="outline" size="sm">Skapa projekt – 249 kr/mån exkl. moms</CtaPill>
              <InstallAppButton variant="outline" size="sm" label="Installera app" />
            </div>
          </div>

          <div className="hidden md:block border border-border rounded-lg bg-card p-7">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Varför viktigt?</h2>
            <ul className="mt-4 space-y-3.5">
              <Feature icon={<ShieldCheck className="h-5 w-5" />} title="Lagkrav från Skatteverket">
                Krav på alla byggarbetsplatser där byggkostnaden överstiger fyra prisbasbelopp. Vite vid kontroll utan digital liggare.
              </Feature>
              <Feature icon={<Zap className="h-5 w-5" />} title="Igång på fem minuter">
                Skapa projektet, lägg till företag och personer, skriv ut QR-koden. Klart.
              </Feature>
              <Feature icon={<Wallet className="h-5 w-5" />} title="249 kr per projekt och månad (exkl. moms)">
                Endast aktiva projekt kostar. Du betalar bara för det som faktiskt pågår.
              </Feature>
            </ul>
            <div className="mt-5 pt-5 border-t border-border space-y-2">
              <Row text="Obegränsat antal personer och företag" />
              <Row text="Live-vy över vilka som är på plats" />
              <Row text="Export till CSV och PDF vid inspektion" />
            </div>
          </div>
        </div>
      </main>

      <section className="hidden md:block border-t border-border bg-muted/30">
        <div className="mx-auto max-w-3xl w-full px-4 py-14">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
            Vanliga frågor om elektronisk personalliggare
          </h2>
          <p className="mt-2 text-muted-foreground">
            Allt om kraven på personalliggare för bygg – vad lagen säger, vad det kostar och hur du kommer igång.
          </p>

          <Accordion type="single" collapsible className="mt-8">
            {FAQ_ITEMS.map((item, i) => (
              <AccordionItem key={item.q} value={`faq-${i}`}>
                <AccordionTrigger className="text-left text-base font-semibold">{item.q}</AccordionTrigger>
                <AccordionContent className="text-base text-muted-foreground leading-relaxed">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          <div className="mt-8 flex flex-wrap gap-3">
            <CtaPill to="/login" variant="outline" size="sm">Skapa projekt – 249 kr/mån exkl. moms</CtaPill>
            <CtaPill to="/krav" variant="outline" size="sm" leftIcon={<FileText className="h-3.5 w-3.5" />}>
              Läs mer om Skatteverkets krav
            </CtaPill>
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}

const FAQ_ITEMS: { q: string; a: string }[] = [
  {
    q: "Vad är en elektronisk personalliggare?",
    a: "En elektronisk personalliggare är en digital närvarolista för byggarbetsplatsen. Alla som arbetar på plats checkar in och ut digitalt, och uppgifterna sparas så att Skatteverket kan kontrollera vilka som varit på arbetsplatsen och när.",
  },
  {
    q: "När är personalliggare för bygg ett krav?",
    a: "Personalliggare krävs på byggarbetsplatser där den totala byggkostnaden överstiger fyra prisbasbelopp. Byggherren ansvarar för att liggaren finns och hålls tillgänglig, medan varje företag på plats ansvarar för att deras egen personal registreras.",
  },
  {
    q: "Vad händer om personalliggaren saknas vid kontroll?",
    a: "Skatteverket kan besöka byggarbetsplatsen utan förvarning. Saknas personalliggaren, eller är den inte uppdaterad, kan kontrollavgift tas ut – både för avsaknad av liggare och per person som inte är registrerad.",
  },
  {
    q: "Vad kostar en elektronisk personalliggare hos Byggliggaren?",
    a: "249 kr per månad och aktivt projekt, exklusive moms. Obegränsat antal personer och företag ingår, liksom både webb och app. Ingen bindningstid – du betalar bara för de projekt som är aktiva.",
  },
  {
    q: "Hur checkar arbetarna in och ut?",
    a: "Arbetaren skannar QR-koden på arbetsplatsen med mobilkameran och checkar in med ett tryck. Utcheckning fungerar likadant. Ingen inloggning eller app-installation krävs för arbetaren.",
  },
  {
    q: "Behöver jag installera en app eller köpa hårdvara?",
    a: "Nej. Byggliggaren fungerar direkt i webbläsaren och kan installeras som app på iOS och Android om du vill – appen ingår i priset. Du behöver ingen terminal, inga kort och ingen annan hårdvara. Skriv ut QR-koden och kom igång.",
  },
  {
    q: "Stödjer personalliggaren flera språk?",
    a: "Ja, in- och utcheckning finns på 22 språk, bland annat polska, litauiska, tyska, engelska och ukrainska. Arbetaren väljer själv språk innan incheckning.",
  },
  {
    q: "Hur länge ska uppgifterna sparas?",
    a: "Uppgifterna i personalliggaren ska hållas tillgängliga för Skatteverket under pågående byggverksamhet och två år efter att byggverksamheten avslutats. I Byggliggaren sparas historiken digitalt och kan exporteras till CSV eller PDF vid kontroll.",
  },
  {
    q: "Hur snabbt kan jag komma igång?",
    a: "På några minuter. Du skapar projektet, lägger till företag och personer, aktiverar projektet och skriver ut QR-koden i A4-format till arbetsplatsen.",
  },
];

function HeroRotator() {
  const [index, setIndex] = useState(0);
  // Bild 2 och 3 monteras först efter första målningen, så de aldrig
  // konkurrerar med hjältebilden om bandbredd vid sidladdning.
  const [mountRest, setMountRest] = useState(false);

  useEffect(() => {
    const start = setTimeout(() => setMountRest(true), 1200);
    const t = setInterval(() => setIndex((i) => (i + 1) % HERO_IMAGES.length), 3000);
    return () => {
      clearTimeout(start);
      clearInterval(t);
    };
  }, []);

  return (
    <>
      {HERO_IMAGES.map((img, i) =>
        i > 0 && !mountRest ? null : (
          <img
            key={img.src}
            src={img.src}
            alt={img.alt}
            title={img.title}
            width={1280}
            height={720}
            decoding={i === 0 ? "sync" : "async"}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${i === index ? "opacity-100" : "opacity-0"}`}
            loading={i === 0 ? "eager" : "lazy"}
            fetchPriority={i === 0 ? "high" : "low"}
          />
        ),
      )}
    </>
  );
}


function Feature({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {

  return (
    <li className="flex gap-3">
      <div className="text-primary mt-0.5 shrink-0">{icon}</div>
      <div>
        <h3 className="font-medium text-sm">{title}</h3>
        <div className="text-sm text-muted-foreground leading-snug">{children}</div>
      </div>
    </li>
  );
}

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-accent text-brand-accent-foreground">
        <Check className="h-4 w-4" strokeWidth={3} />
      </span>
      <span>{children}</span>
    </li>
  );
}

function Row({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <Check className="h-4 w-4 text-success shrink-0" />
      <span>{text}</span>
    </div>
  );
}
