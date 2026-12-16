import { trackEvent } from "@/lib/tracker";
import { canTrack } from "@/lib/consent";
import { useRef } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Play } from "lucide-react";
import { FAQ_ITEMS } from "@/data/landing-faq";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { MarketingCheck } from "@/components/MarketingCheck";
import { SkatteverketSource } from "@/components/SkatteverketSource";
import { StoreBadges } from "@/components/StoreBadges";
import heroImage from "@/assets/byggliggaren-qr-incheckning-film.webp.asset.json";
import filmPoster from "@/assets/kom-igang-film-poster.webp.asset.json";
import film from "@/assets/byggliggaren-kom-igang-60s.mp4.asset.json";
import fortnoxLogoSmall from "@/assets/fortnox-logo-small.webp";
import bokioLogoSmall from "@/assets/bokio-logo-small.webp";
import { AVERAGE_RATING, GOOGLE_REVIEWS_URL } from "@/data/google-reviews";

const MANUAL_PATH = "/anvandarmanual.pdf";

const BASE_POINTS = [
  "Incheckning med QR-kod och egen mobil – ingen kortläsare",
  "Obegränsat antal personer och företag",
  "Företagen på projektet kontrolleras mot SCB:s företagsregister (F-skatt, konkurs, avregistrering)",
  "Underlag till Skatteverket vid kontroll, export till CSV och PDF",
  "Återsamlingslista vid larm eller utrymningsövning",
  "22 språk för personalen på plats",
];

const ADDON_POINTS = [
  "Entreprenaddagbok med dagsrapport, bilder och väder från SMHI",
  "Digital skyddsrond med checklista i mobilen och foto på avvikelser",
  "Godkänt skyddsrondsprotokoll som PDF, infört i dagboken",
  "Arbetsmiljöplanen öppnas i mobilen vid första incheckningen",
  "Godkännanden sparas med namn, företag, tidpunkt och planversion",
  "Byggherren kan följa rapporterna med visningsbehörighet",
];

const TRUST = [
  { title: "Möter Skatteverkets krav", text: "Elektronisk personalliggare som kan visas direkt på arbetsplatsen vid en oanmäld kontroll." },
  { title: "Dataskydd enligt GDPR", text: "Uppgifterna lagras inom EU, krypteras och säljs aldrig vidare. Bara behöriga i projektet kommer åt dem." },
  { title: "Ingen bindningstid", text: "Fast pris per projekt och månad. Avsluta när projektet är färdigställt." },
];

export function ConstructionLandingDraft() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playFilm = () => {
    const video = videoRef.current;
    if (!video) return;
    video.scrollIntoView({ behavior: "smooth", block: "center" });
    void video.play().catch(() => undefined);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <section className="relative isolate overflow-hidden bg-landing-hero text-landing-hero-foreground" aria-labelledby="landing-title">
          <div className="mx-auto max-w-6xl px-5 py-7 sm:py-14 lg:py-20">
            <div className="max-w-2xl lg:max-w-136 xl:max-w-2xl">
              <h1 id="landing-title" className="text-3xl font-bold leading-tight tracking-tight sm:text-5xl [text-wrap:balance]">
                Elektronisk personalliggare för bygg
              </h1>
              <p className="mt-2 text-xl font-medium text-landing-hero-muted sm:text-2xl">I mobilen och på webben.</p>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-landing-hero-muted sm:text-lg">
                Personalen checkar in med QR-kod och sin egen mobil. Inga kortläsare och ingen bindningstid – för egna medarbetare och underentreprenörer.
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3">
                <Link to="/login" data-start-cta className="inline-flex items-center gap-2 rounded-full bg-brand-accent px-6 py-3 text-base font-semibold text-brand-accent-foreground shadow-sm transition-opacity hover:opacity-90">
                  Skapa projekt – 299 kr/mån
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <button type="button" onClick={playFilm} className="inline-flex items-center gap-2 rounded-full border border-landing-hero-foreground/40 px-4 py-3 text-sm font-semibold transition-colors hover:bg-landing-hero-foreground/10 sm:px-5 sm:text-base">
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Se filmen (60 sek)
                </button>
              </div>
              <div className="mt-2">
                <StoreBadges />
              </div>
              <p className="mt-3 text-sm text-landing-hero-muted">Per projekt, exkl. moms.</p>
              <p className="mt-1 text-sm text-landing-hero-muted">App för iPhone och Android, eller direkt i webbläsaren. Allt ingår i priset.</p>
              <a href={GOOGLE_REVIEWS_URL} target="_blank" rel="noopener noreferrer" aria-label={`Google Rating ${AVERAGE_RATING.toString().replace(".", ",")}`} className="mt-5 inline-flex items-center gap-2 text-sm hover:opacity-80">
                <span className="text-lg leading-none text-brand-accent" aria-hidden="true">★★★★★</span>
                <span className="font-semibold">Google Rating</span>
              </a>
            </div>
          </div>
          {/* Samma bild i mobil (under texten) och på dator (till höger), så den bara hämtas en gång. */}
          <img
            src={heroImage.url}
            alt="Byggare checkar in genom att skanna QR-skylten med mobilen"
            width={1460}
            height={864}
            fetchPriority="high"
            className="block aspect-video w-full object-cover lg:absolute lg:inset-y-0 lg:right-0 lg:-z-20 lg:aspect-auto lg:h-full lg:w-1/2 lg:object-[43%_50%]"
          />
          <div className="absolute inset-y-0 right-0 -z-10 hidden w-1/2 bg-linear-to-r from-landing-hero via-landing-hero/30 via-20% to-transparent to-55% lg:block" aria-hidden="true" />
        </section>

        <section className="border-b border-border bg-surface" aria-labelledby="film-title">
          <div className="mx-auto max-w-4xl px-5 py-10 sm:py-14">
            <h2 id="film-title" className="text-2xl font-semibold tracking-tight">Så kommer du igång – på 60 sekunder</h2>
            <p className="mt-2 text-muted-foreground">Från projekt och QR-skylt till incheckning och underlag vid kontroll.</p>
            <video
              onPlaying={async (event) => {
                const video = event.currentTarget;
                if (video.dataset["filmTracked"] || !(await canTrack())) return;
                if (video.dataset["filmTracked"]) return;
                video.dataset["filmTracked"] = "1";
                void trackEvent("film_started", "byggliggaren", { film: "introduction" });
                window.__lovableEvents?.track?.("project.film_started", { site: "byggliggaren", film: "introduction" });
              }}
              ref={videoRef}
              controls
              playsInline
              preload="none"
              poster={filmPoster.url}
              width={1920}
              height={1080}
              className="mt-6 aspect-video w-full rounded-xl border border-border bg-landing-hero shadow-lg"
            >
              <source src={film.url} type="video/mp4" />
            </video>
            <a href={MANUAL_PATH} target="_blank" rel="noopener" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary underline underline-offset-4">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Läs användarhandboken (PDF)
            </a>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-10 sm:py-14" aria-labelledby="offer-title">
          <h2 id="offer-title" className="text-2xl font-semibold tracking-tight">Personalliggare – med tillägg när du behöver mer</h2>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <article className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Grundtjänst</p>
              <h3 className="mt-1 text-xl font-semibold">Personalliggare</h3>
              <p className="mt-3"><span className="text-3xl font-bold text-brand-accent">299 kr</span><span className="ml-2 text-muted-foreground">/ månad och projekt, exkl. moms</span></p>
              <PointList points={BASE_POINTS} />
              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-border pt-4 text-sm text-muted-foreground">
                <span>Integrationer ingår:</span>
                <a href="/fortnox" aria-label="Integration mot Fortnox" className="inline-flex h-7 items-center rounded-sm bg-white px-2"><img src={fortnoxLogoSmall} alt="Fortnox" width={110} height={20} loading="lazy" className="max-h-5 w-auto" /></a>
                <span className="inline-flex h-7 items-center rounded-sm bg-white px-2"><img src={bokioLogoSmall} alt="Bokio" width={110} height={20} loading="lazy" className="max-h-5 w-auto" /></span>
              </div>
              <Link to="/personalliggare-app" className="mt-4 inline-block text-sm font-semibold text-primary underline underline-offset-4">Personalliggare som app</Link>
            </article>
            <article className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-primary">Valfritt tillägg</p>
              <h3 className="mt-1 text-xl font-semibold">Arbetsmiljö &amp; Entreprenaddagbok</h3>
              <p className="mt-3"><span className="text-3xl font-bold">+229 kr</span><span className="ml-2 text-muted-foreground">/ månad och projekt, exkl. moms</span></p>
              <PointList points={ADDON_POINTS} />
              <p className="mt-5 border-t border-border pt-4 text-sm text-muted-foreground">Ansvaret för planens innehåll och arbetsmiljön ligger kvar hos byggherren och BAS-P/BAS-U.</p>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
                <Link to="/entreprenaddagbok" className="text-primary underline underline-offset-4">Digital entreprenaddagbok</Link>
                <Link to="/skyddsrond" className="text-primary underline underline-offset-4">Digital skyddsrond</Link>
              </div>
            </article>
          </div>
        </section>

        <section className="border-y border-border bg-surface" aria-labelledby="trust-title">
          <div className="mx-auto max-w-6xl px-5 py-10 sm:py-12">
            <h2 id="trust-title" className="text-xl font-semibold tracking-tight">Tryggt för hela arbetsplatsen</h2>
            <ul className="mt-6 grid gap-7 sm:grid-cols-3">
              {TRUST.map(({ title, text }) => (
                <li key={title} className="flex items-start gap-3">
                  <MarketingCheck size="md" />
                  <div><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p></div>
                </li>
              ))}
            </ul>
            <SkatteverketSource />
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-10 sm:py-14" aria-labelledby="faq">
          <h2 id="faq" className="text-xl font-semibold tracking-tight">Vanliga frågor</h2>
          <p className="mt-2 text-muted-foreground">
            Om <Link to="/elektronisk-personalliggare" className="text-primary underline underline-offset-2">elektronisk personalliggare</Link>,{" "}
            <Link to="/personalliggare-bygg" className="text-primary underline underline-offset-2">personalliggare bygg</Link> och Skatteverkets krav på byggarbetsplatser.
          </p>
          <div className="mt-4 space-y-3">
            {FAQ_ITEMS.map((item) => (
              <details key={item.q} className="rounded-xl border border-border bg-card p-4">
                <summary className="cursor-pointer font-semibold">{item.q}</summary>
                <div className="mt-2 text-base leading-relaxed text-muted-foreground">{item.answer ?? item.a}</div>
              </details>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
            <Link to="/krav" className="text-primary underline underline-offset-4">Vad kräver Skatteverket?</Link>
            <Link to="/behover-jag-personalliggare" className="text-primary underline underline-offset-4">Behöver jag en personalliggare?</Link>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}

function PointList({ points }: { points: string[] }) {
  return (
    <ul className="mt-5 space-y-3 text-sm">
      {points.map((text) => (
        <li key={text} className="flex gap-3"><MarketingCheck /><span>{text}</span></li>
      ))}
    </ul>
  );
}
