import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldCheck, Zap, Wallet, FileText, HelpCircle, BookOpen } from "lucide-react";

import { FAQ_ITEMS } from "@/data/landing-faq";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { supabase } from "@/integrations/supabase/client";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";
import { SwedishCityTicker } from "@/components/SwedishCityTicker";
import { InstallAppButton } from "@/components/InstallAppButton";
import { AppLoadingMark } from "@/components/AppLoadingMark";
import { PizzaLanding, pizzaHead } from "@/components/pizza/PizzaLanding";
import { LoggenLanding, loggenHead } from "@/components/personalloggen/LoggenLanding";
import { getSiteBrand } from "@/lib/site-brand";
import heroQrCheckin from "@/assets/hero-qr-checkin.webp";
import heroQrCheckin720 from "@/assets/hero-qr-checkin-720.webp";

// Webbläsaren väljer minsta bild som räcker för skärmen (skarp på alla enheter).
const HERO_SRCSET = `${heroQrCheckin720} 720w, ${heroQrCheckin} 1179w`;
const HERO_SIZES = "(min-width: 1152px) 552px, (min-width: 768px) 46vw, 100vw";
import heroAppWebblasareAsset from "@/assets/hero-app-webblasare.png.asset.json";
import heroPersonalliggareUtanKrangelAsset from "@/assets/personalliggare-utan-krangel-hero.png.asset.json";
import heroAppWebblasareOptimized from "@/assets/hero-app-webblasare-662.webp";
import heroUtanKrangelOptimized from "@/assets/personalliggare-utan-krangel-hero-662.webp";
import fortnoxLogoSmall from "@/assets/fortnox-logo-small.webp";
import bokioLogoSmall from "@/assets/bokio-logo-small.webp";
import {
  AVERAGE_RATING,
  GOOGLE_REVIEWS_URL,
  aggregateRatingJsonLd,
  reviewsJsonLd,
} from "@/data/google-reviews";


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
    alt: "Byggliggaren – elektronisk personalliggare i app eller webbläsare, visad på två mobiler bredvid hantverkare",
    title: "Elektronisk personalliggare i app och webbläsare",
  },
  {
    src: heroUtanKrangelOptimized,
    alt: "Personalliggare utan krångel – byggarbetare visar Byggliggaren-appen med QR-incheckning på byggarbetsplats",
    title: "Personalliggare utan krångel – Byggliggaren app och webb",
  },
];




export const Route = createFileRoute("/")({
  head: ({ loaderData }) => loaderData?.brand === "personalloggen" ? loggenHead : loaderData?.brand === "pizza" ? pizzaHead : ({
    meta: [
      { title: "Elektronisk personalliggare för bygg | Byggliggaren" },
      {
        name: "description",
        content:
          "Elektronisk personalliggare för bygg från 299 kr/mån. QR-incheckning med mobilen, ingen ID06-bricka och ingen bindningstid.",
      },

      { property: "og:title", content: "Elektronisk personalliggare för bygg – 299 kr/mån | Byggliggaren" },
      {
        property: "og:description",
        content:
          "Elektronisk personalliggare för bygg från 299 kr/mån. QR-incheckning med mobilen, ingen ID06-bricka och ingen bindningstid.",
      },

      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://byggliggaren.com/" },
      { property: "og:image", content: `https://byggliggaren.com${heroAppWebblasare}` },
      { property: "og:image:alt", content: "Byggliggaren – enkel personalliggare i app eller webbläsare" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: `https://byggliggaren.com${heroAppWebblasare}` },

    ],

    links: [
      { rel: "canonical", href: "https://byggliggaren.com/" },
      // Förhandsladda hjältebilden (LCP) så första intrycket kommer direkt.
      {
        rel: "preload",
        as: "image",
        href: heroQrCheckin720,
        imageSrcSet: HERO_SRCSET,
        imageSizes: HERO_SIZES,
        fetchPriority: "high",
      },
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
            "Enkel elektronisk personalliggare för byggbranschen. Använd direkt i webbläsaren utan installation, eller installera som app på iOS/Android — app ingår kostnadsfritt i priset. Integration mot Fortnox för bokföring, fakturering och lön ingår. Uppfyller Skatteverkets krav, incheckning via QR-kod i mobilen.",
          featureList: [
            "QR-incheckning i mobilen utan app",
            "Live-vy över närvaro på arbetsplatsen",
            "Export till CSV, PDF och SKV-XML",
            "Integration mot Fortnox för bokföring, fakturering och lön",
            "Obegränsat antal personer och underentreprenörer",
            "22 språk vid in- och utcheckning",
          ],
          offers: {
            "@type": "Offer",
            price: "299",
            priceCurrency: "SEK",
            description: "299 kr per månad och projekt · webb, app och Fortnox-integration ingår",
          },
          aggregateRating: aggregateRatingJsonLd(),
          review: reviewsJsonLd(),

        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          "@id": "https://byggliggaren.com/#organization",
          name: "Byggliggaren",
          alternateName: "Personalliggare.io",
          url: "https://byggliggaren.com",
          logo: "https://byggliggaren.com/logo.jpeg",
          description:
            "Svenskt företag som erbjuder en enkel elektronisk personalliggare för byggbranschen och andra branscher med lagkrav på personalliggare. Tjänsten hjälper kunder att möta Skatteverkets krav.",
          foundingLocation: { "@type": "Country", name: "Sverige" },
          areaServed: "SE",
          knowsAbout: [
            "personalliggare",
            "elektronisk personalliggare",
            "e-liggare",
            "Skatteverkets krav på personalliggare",
            "byggarbetsplats",
          ],
          sameAs: ["https://personalliggare.io"],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ_ITEMS.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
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
  loader: () => ({ brand: getSiteBrand() }),
  component: HomeSwitch,
});

function HomeSwitch() {
  const { brand } = Route.useLoaderData();
  const [previewSite, setPreviewSite] = useState<string | null>(null);
  useEffect(() => {
    setPreviewSite(new URLSearchParams(window.location.search).get("site"));
  }, []);
  const effective = previewSite ?? brand;
  if (effective === "personalloggen") return <LoggenLanding />;
  return effective === "pizza" ? <PizzaLanding /> : <Landing />;
}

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
        <AppLoadingMark label="Loggar in…" />
      </div>
    );
  }

  return (

    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />

      <main className="flex-1 flex items-start md:items-center">
        <div className="mx-auto max-w-6xl w-full px-4 pt-2 pb-1 md:py-8 space-y-6 md:space-y-10">

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-10 md:items-start">

            {/* Vänster: bild, rubrik, pris, CTA */}
            <div className="min-w-0">
              <div className="relative mb-2 w-full aspect-[16/9] rounded-lg border border-border overflow-hidden bg-muted">
                <HeroRotator />
                <div className="absolute bottom-2 right-2 flex flex-col items-end gap-1 bg-background/90 backdrop-blur-sm border border-border rounded-lg px-3 py-2 shadow-lg z-10">
                  <ProjectCounter label="pågående projekt" />
                  <SwedishCityTicker />
                </div>
              </div>

              <h1 className="text-[1.15rem] md:text-5xl font-bold tracking-tight leading-[1.15] whitespace-nowrap md:whitespace-normal">
                <span className="inline-block">Elektronisk Personalliggare</span>{" "}
                för bygg
              </h1>

              <a
                href={GOOGLE_REVIEWS_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Google Rating ${AVERAGE_RATING.toString().replace(".", ",")}`}
                className="mt-3 inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-sm hover:opacity-80 transition-opacity"
              >
                <span className="text-brand-accent text-lg leading-none" aria-hidden="true">★★★★★</span>
                <span className="font-semibold text-foreground">Google Rating</span>
              </a>

              <div className="mt-3 md:mt-4 min-w-0 rounded-xl border border-border bg-card px-4 py-3 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
                      <span className="text-2xl md:text-3xl font-bold text-brand-accent">299 kr</span>
                      <span className="text-sm md:text-base font-semibold text-foreground break-words">/mån per projekt</span>
                    </p>
                    <p className="mt-1 flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs md:text-base text-muted-foreground break-words [text-wrap:pretty]">
                      Exkl. moms <span className="text-muted-foreground/50">·</span> Ingen bindningstid{" "}
                      <span className="whitespace-nowrap">
                        <span className="text-muted-foreground/50">·</span> Webb + app ingår{" "}
                        <span className="text-muted-foreground/50">·</span> Integrationer
                      </span>
                    </p>
                    <a
                      href="/anvandarmanual.pdf"
                      target="_blank"
                      rel="noopener"
                      className="mt-2 inline-flex items-center gap-1.5 text-xs md:text-sm font-semibold text-primary hover:underline"
                    >
                      <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Läs användarhandboken
                    </a>
                  </div>
                  <div className="shrink-0 flex flex-col items-center gap-1">
                    <a
                      href="/fortnox"
                      className="inline-flex h-7 md:h-8 w-28 items-center justify-center bg-white px-2 rounded-sm"
                      title="Integration mot Fortnox – bokföring & fakturering"
                      aria-label="Integration mot Fortnox – bokföring & fakturering"
                    >
                      <img
                        src={fortnoxLogoSmall}
                        alt="Fortnox"
                        className="max-h-5 md:max-h-6 max-w-full w-auto"
                        width={110}
                        height={20}
                        loading="lazy"
                      />
                    </a>
                    <span
                      className="inline-flex h-7 md:h-8 w-28 items-center justify-center bg-white px-2 rounded-sm"
                      title="Integration mot Bokio – bokföring & fakturering"
                    >
                      <img
                        src={bokioLogoSmall}
                        alt="Bokio"
                        className="max-h-5 md:max-h-6 max-w-full w-auto"
                        width={110}
                        height={20}
                        loading="lazy"
                      />
                    </span>
                  </div>
                </div>
              </div>

            </div>

            {/* Höger: vad som ingår + varför viktigt */}
            <div className="min-w-0 space-y-6 md:space-y-8">
              <div>
                <h2 className="text-base md:text-lg font-semibold tracking-tight">Det här ingår i priset</h2>
                <ul className="mt-4 space-y-3 text-base md:text-lg text-muted-foreground leading-snug">
                  <Bullet>
                    <strong className="font-semibold text-foreground">Enkel och smidig</strong> – sköt personalliggaren i webbläsaren eller appen.
                  </Bullet>
                  <Bullet>
                    <strong className="font-semibold text-foreground">App eller webb</strong> – använd den kostnadsfria appen (iOS/Android) eller tjänsten direkt i webbläsaren, båda ingår i priset.
                  </Bullet>
                  <Bullet>
                    <strong className="font-semibold text-foreground">Obegränsat antal</strong> personer och företag – ett fast pris per projekt.
                  </Bullet>
                  <Bullet>
                    <strong className="font-semibold text-foreground">22 språk</strong> – bland annat polska, litauiska, tyska, engelska och ukrainska.
                  </Bullet>
                  <Bullet>
                    <strong className="font-semibold text-foreground">Telefonbok</strong> – valfri funktion där alla på projektet snabbt hittar telefonnummer till övriga på arbetsplatsen.
                  </Bullet>
                  <Bullet>
                    <strong className="font-semibold text-foreground">Arbetsmiljöplan, riskbedömning och F-skattebevis</strong> – obligatoriska dokument redo vid inspektion (valfritt tillägg).
                  </Bullet>
                </ul>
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
                  <Feature icon={<Wallet className="h-5 w-5" />} title="299 kr per projekt och månad (exkl. moms)">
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
          </div>

          {/* FAQ i fullbredd under */}
          <div className="rounded-xl border border-border bg-card p-4 md:p-5">
            <h2 id="faq" className="text-base md:text-lg font-semibold tracking-tight">FAQ – Vanliga frågor</h2>
            <p className="mt-1 text-base text-muted-foreground">
              Svar på de vanligaste frågorna om personalliggare, elektronisk personalliggare och
              Skatteverkets krav på byggarbetsplatser.
            </p>
            <Accordion type="single" collapsible className="mt-4">
              {FAQ_ITEMS.map((item) => (
                <AccordionItem
                  key={item.q}
                  value={item.q}
                  className="border-border"
                >
                  <AccordionTrigger className="text-left text-sm font-medium py-3 hover:no-underline">
                    {item.q}
                  </AccordionTrigger>
                  <AccordionContent
                    forceMount
                    className="text-sm text-muted-foreground leading-relaxed data-[state=closed]:hidden"
                  >
                    {item.answer ?? item.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
            <SkatteverketSource />

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <CtaPill to="/login" variant="outline" size="sm" block>
                Skapa projekt – 299 kr/mån exkl. moms
              </CtaPill>
              <InstallAppButton variant="outline" size="sm" label="Installera app" block />
              <CtaPill to="/krav" variant="outline" size="sm" leftIcon={<FileText className="h-4 w-4" />} block>
                Vad kräver Skatteverket?
              </CtaPill>
              <CtaPill to="/behover-jag-personalliggare" variant="outline" size="sm" leftIcon={<HelpCircle className="h-4 w-4" />} block>
                Behöver jag en personalliggare?
              </CtaPill>
            </div>
          </div>

        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}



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
            src={i === 0 ? heroQrCheckin720 : img.src}
            srcSet={i === 0 ? HERO_SRCSET : undefined}
            sizes={i === 0 ? HERO_SIZES : undefined}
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
      <MarketingCheck size="md" />
      <span>{children}</span>
    </li>
  );
}

function Row({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <MarketingCheck />
      <span>{text}</span>
    </div>
  );
}
