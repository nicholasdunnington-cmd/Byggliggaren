import { videoHeadScripts } from "@/lib/video-seo";
import { trackEvent } from "@/lib/tracker";
import { canTrack } from "@/lib/consent";
import { useEffect as usePizzaEffect, useState as usePizzaState } from "react";
import { getSiteBrand, readPreviewSite } from "@/lib/site-brand";
import { PizzaFunktion } from "@/components/pizza/PizzaPages";
import { pizzaFunktionHead } from "@/lib/pizza-pages-head";
import { LoggenFunktion } from "@/components/personalloggen/LoggenPages";
import { loggenFunktionHead } from "@/lib/personalloggen-pages-head";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { getIsEntreprenadkollLegalSite } from "@/lib/entreprenadkoll-site";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CheckinQr } from "@/components/CheckinQr";
import filmPoster from "@/assets/kom-igang-film-poster.webp.asset.json";
import film from "@/assets/byggliggaren-kom-igang-60s.mp4.asset.json";
import { StoreBadges } from "@/components/StoreBadges";
import logo from "@/assets/logo.webp";

export const Route = createFileRoute("/funktion")({
  validateSearch: (search: Record<string, unknown>): { site?: string } => typeof search["site"] === "string" ? { site: search["site"] } : {},
  beforeLoad: ({ search }) => {
    if (getIsEntreprenadkollLegalSite(search.site)) throw redirect({ to: "/", statusCode: 301 });
  },
  head: ({ loaderData }) => loaderData?.brand === "personalloggen" ? loggenFunktionHead : loaderData?.brand === "pizza" ? pizzaFunktionHead : ({
    meta: [
      { title: "Så fungerar Byggliggaren – 4 enkla steg | Personalliggare" },
      {
        name: "description",
        content:
          "Så fungerar Byggliggaren: QR-incheckning i mobilen, live-närvaro, automatisk F-skattekontroll av underentreprenörer och återsamlingslista vid larm.",
      },
      { property: "og:title", content: "Så fungerar Byggliggaren – 4 enkla steg" },
      {
        property: "og:description",
        content:
          "Den smidiga personalliggaren – i webbläsare eller app. App ingår kostnadsfritt i priset · fungerar direkt i webbläsaren. Skapa projekt, skriv ut QR-kod, checka in med mobilen och följ närvaro live.",
      },
      { property: "og:url", content: "https://byggliggaren.com/funktion" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/funktion" }],
    scripts: [
      ...videoHeadScripts("byggliggaren", "/funktion"),
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Byggliggaren", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Så fungerar det", item: "https://byggliggaren.com/funktion" },
          ],
        }),
      },
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "HowTo",
          name: "Så kommer du igång med Byggliggaren – elektronisk personalliggare på 5 minuter",
          description:
            "Skapa en elektronisk personalliggare för din byggarbetsplats och uppfyll Skatteverkets krav i fyra steg.",
          totalTime: "PT5M",
          estimatedCost: { "@type": "MonetaryAmount", currency: "SEK", value: "299" },
          step: [
            {
              "@type": "HowToStep",
              position: 1,
              name: "Skapa projektet",
              text: "Logga in och skapa ett nytt byggprojekt med arbetsplatsens adress och period.",
              url: "https://byggliggaren.com/funktion#skapa",
            },
            {
              "@type": "HowToStep",
              position: 2,
              name: "Skriv ut QR-koden",
              text: "Ladda ner och skriv ut QR-skylten. Sätt upp den vid arbetsplatsens entré.",
              url: "https://byggliggaren.com/funktion#qr",
            },
            {
              "@type": "HowToStep",
              position: 3,
              name: "Hantverkarna checkar in med mobilen",
              text: "Arbetarna skannar QR-koden, väljer företag och checkar in på under fem sekunder. Stöd för 22 språk.",
              url: "https://byggliggaren.com/funktion#incheckning",
            },
            {
              "@type": "HowToStep",
              position: 4,
              name: "Följ närvaro live och exportera",
              text: "Se vilka som är på plats i realtid. Vid Skatteverkets kontroll exporterar du liggaren som CSV, PDF eller SKV-XML.",
              url: "https://byggliggaren.com/funktion#export",
            },
          ],
        }),
      },
    ],
  }),
  loader: () => ({ brand: getSiteBrand() }),
  component: BrandSwitch,
});

function FunktionPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-10 md:py-14">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">
          Så fungerar Byggliggaren
        </h1>
        <p className="mt-3 text-base md:text-lg leading-relaxed text-muted-foreground max-w-xl">
          Se filmen på 60 sekunder: från projekt och QR-skylt till incheckning och underlag vid kontroll.
        </p>

        <div className="mt-8 max-w-4xl">
          <video
              onPlaying={async (event) => {
                const video = event.currentTarget;
                if (video.dataset["filmTracked"] || !(await canTrack())) return;
                if (video.dataset["filmTracked"]) return;
                video.dataset["filmTracked"] = "1";
                void trackEvent("film_started", "byggliggaren", { film: "introduction" });
                window.__lovableEvents?.track?.("project.film_started", { site: "byggliggaren", film: "introduction" });
              }}
            aria-label="Film: kom igång med Byggliggaren på 60 sekunder"
            controls
            playsInline
            preload="none"
            poster={filmPoster.url}
            width={1920}
            height={1080}
            className="aspect-video w-full rounded-xl border border-border bg-landing-hero shadow-lg"
          >
            <source src={film.url} type="video/mp4" />
            Din webbläsare kan inte spela filmen. <a href={film.url}>Öppna filmen</a>.
          </video>
          <div className="app-web-only mt-5 flex flex-wrap items-center gap-3">
            <StoreBadges />
            <span className="text-sm text-muted-foreground">Appen finns i App Store och Google Play – eller använd Byggliggaren direkt i webbläsaren.</span>
          </div>
        </div>

        <section className="mt-16">
          <h2 className="text-lg md:text-xl font-semibold">
            Så här ser det ut i praktiken
          </h2>

          <div className="mt-8 grid sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
            <div className="border border-border rounded-xl bg-muted/30 p-6 flex flex-col items-center">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                QR-skylt på arbetsplatsen
              </div>
              <div className="w-full max-w-[250px] bg-card text-card-foreground border-2 border-foreground shadow-sm">
                <div className="flex flex-col items-center px-4 pb-4 pt-5 text-center">
                  <p className="max-w-full break-words text-[18px] font-bold leading-tight">
                    Projekt Vasagatan 12
                  </p>
                  <img src={logo} alt="Byggliggaren" className="mt-4 h-10 w-auto max-w-full object-contain" />
                  <p className="mt-3 text-[9px] font-medium uppercase tracking-[0.28em]">
                    Elektronisk<br />personalliggare
                  </p>
                </div>

                <div className="border-y-2 border-foreground bg-card p-3">
                  <CheckinQr
                    value="https://byggliggaren.com/checkin/projekt-vasagatan-12"
                    size={220}
                    withLogo
                    className="block h-auto w-full"
                  />
                </div>

                <div className="px-4 py-5 text-center">
                  <p className="text-[16px] font-bold leading-snug">
                    Skanna för in-<br />/utcheckning
                  </p>
                  <p className="mt-3 break-all text-[8px] leading-relaxed">
                    byggliggaren.com/checkin/projekt-vasagatan-12
                  </p>
                  <div className="mt-4 border-t border-foreground pt-2 text-[7px] leading-snug">
                    byggliggaren.com · Personalliggaren ska finnas<br />tillgänglig på arbetsplatsen
                  </div>
                </div>
              </div>
              <p className="mt-4 text-xs text-muted-foreground text-center">
                Skrivs ut i A4 och sätts upp synligt vid entré.
              </p>
            </div>

            <div className="border border-border rounded-xl bg-muted/30 p-6 flex flex-col items-center">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                Incheckningsskärm
              </div>
              <div className="w-[180px] h-[320px] bg-foreground rounded-[28px] p-2 shadow-sm">
                <div className="w-full h-full bg-background rounded-[20px] flex flex-col">
                  <div className="h-5 flex items-center justify-center">
                    <div className="w-12 h-1 rounded-full bg-muted-foreground/30" />
                  </div>
                  <div className="flex-1 px-4 py-3 flex flex-col">
                    <img src={logo} alt="Byggliggaren" className="h-5 w-auto object-contain self-start" />

                    <div className="mt-2 text-[13px] font-semibold leading-tight text-foreground">
                      Projekt Vasagatan 12
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Byggherre: Erik Larsson
                    </div>

                    <div className="mt-3 rounded-md border border-border p-2">
                      <div className="text-[9px] uppercase tracking-wide text-muted-foreground">
                        Namn
                      </div>
                      <div className="text-[11px] font-medium">Erik Andersson</div>
                    </div>
                    <div className="mt-2 rounded-md border border-border p-2">
                      <div className="text-[9px] uppercase tracking-wide text-muted-foreground">
                        Personnummer
                      </div>
                      <div className="text-[11px] font-medium">19•• •• •• ••••</div>
                    </div>

                    <div className="mt-auto grid grid-cols-1 gap-1.5">
                      <div className="bg-success text-success-foreground text-[11px] font-semibold rounded-md py-2 text-center">
                        Checka in
                      </div>
                      <div className="bg-destructive text-destructive-foreground text-[11px] font-semibold rounded-md py-2 text-center">
                        Checka ut
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <p className="mt-4 text-xs text-muted-foreground text-center">
                Öppnas i mobilen direkt via QR-koden — hantverkare behöver ingen app och stöd finns på 22 olika språk
              </p>
            </div>
          </div>
        </section>

        <section className="mt-16">
          <h2 className="text-lg md:text-xl font-semibold">
            Vad ingår och vad är tillägg?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground max-w-xl">
            Allt du behöver för en godkänd elektronisk personalliggare ingår i grundpriset. Välj
            tillägg om du behöver mer.
          </p>

          <div className="mt-8 max-w-3xl mx-auto overflow-hidden rounded-2xl border border-border">
            {/* Header row */}
            <div className="grid grid-cols-[1fr_88px_88px] sm:grid-cols-[1fr_120px_120px] bg-surface">
              <div className="px-4 sm:px-5 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Funktion
              </div>
              <div className="flex items-center justify-center py-3 text-xs font-semibold uppercase tracking-wide text-primary">
                Ingår
              </div>
              <div className="flex items-center justify-center py-3 text-xs font-semibold uppercase tracking-wide text-brand-accent">
                Tillägg
              </div>
            </div>

            {/* Included features */}
            {[
              "App (iOS/Android)",
              "Inloggning i webbläsare",
              "QR-incheckning med mobilen",
              "Automatisk utcheckning",
              "Export till Skatteverket (CSV, PDF, SKV-XML)",
              "Integration mot Fortnox & Bokio",
              "Telefonbok för projektet",
              "Valfri platsloggning",
            ].map((label, i) => (
              <div
                key={label}
                className={`grid grid-cols-[1fr_88px_88px] sm:grid-cols-[1fr_120px_120px] border-t border-border bg-card ${i % 2 ? "" : "bg-muted/20"}`}
              >
                <div className="px-4 sm:px-5 py-3 text-sm font-medium text-card-foreground">{label}</div>
                <div className="flex items-center justify-center py-3">
                  <MarketingCheck size="md" className="mt-0" />
                </div>
                <div className="flex items-center justify-center py-3">
                  <span className="h-1.5 w-1.5 rounded-full bg-border" aria-hidden="true" />
                </div>
              </div>
            ))}

            {/* Add-on feature */}
            <div className="grid grid-cols-[1fr_88px_88px] sm:grid-cols-[1fr_120px_120px] border-t-2 border-brand-accent/40 bg-brand-accent/5">
              <div className="px-4 sm:px-5 py-4">
                <div className="text-sm font-semibold text-card-foreground">
                  Arbetsmiljö & Entreprenaddagbok
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Arbetsmiljöplan, riskbedömning & F-skattebevis samlade i projektet, med
                  tidsstämplade godkännanden av planen och <Link to="/entreprenaddagbok" className="text-primary underline">digital entreprenaddagbok</Link> med närvaro, bilder, PDF och läsbehörighet för byggherren, samt <Link to="/skyddsrond" className="text-primary underline">digital skyddsrond</Link> med checklista och godkänt protokoll. Valfritt tillägg: 229 kr/mån per projekt (exkl. moms).
                </div>
              </div>
              <div className="flex items-center justify-center py-4">
                <span className="h-1.5 w-1.5 rounded-full bg-border" aria-hidden="true" />
              </div>
              <div className="flex items-center justify-center py-4">
                <MarketingCheck size="md" className="mt-0" />
              </div>
            </div>
          </div>

          <p className="mt-3 text-xs text-muted-foreground max-w-xl">
            Alla priser är exklusive moms. Grundpris: 299 kr/mån per aktivt projekt.
          </p>
        </section>

        <section className="mt-16 max-w-3xl">
          <h2 className="text-lg md:text-xl font-semibold">Från första arbetsdag till kontroll</h2>
          <div className="mt-4 space-y-4 text-muted-foreground">
            <p>
              Projektadministratören lägger in arbetsplats, byggherre och de företag som ska arbeta
              där. Därefter skapas en utskriftsklar A4-skylt med projektets riktiga QR-kod. Arbetaren
              skannar skylten med mobilkameran, väljer företag och registrerar sin ankomst eller
              avfärd. Ingen särskild telefon eller kortläsare behöver köpas in.
            </p>
            <p>
              I projektvyn ser behöriga personer vilka som är på plats och kan gå tillbaka i
              historiken. Uppgifterna kan exporteras som PDF, CSV eller XML i Skatteverkets format.
              Vid ett oanmält kontrollbesök går det därför snabbt att visa aktuell närvaro och lämna
              över efterfrågat underlag.
            </p>
            <p>
              Incheckningen finns på fler än 20 språk, bland annat svenska, engelska, polska,
              ukrainska, tyska och litauiska. Det minskar missförstånd i arbetslag med flera språk.
              Projektet kan dessutom använda telefonbok och kopplingar till Fortnox eller Bokio.
              Företagen på projektet kontrolleras automatiskt mot SCB:s företagsregister (F-skatt,
              konkurs, likvidation och avregistrering), och vid larm eller utrymningsövning finns en
              återsamlingslista där du prickar av alla incheckade.
              Tillägget Arbetsmiljö & Entreprenaddagbok samlar dagsrapporter, skyddsronder, arbetsmiljöplan, riskbedömningar och
              underentreprenörernas F-skattebevis när projektet behöver det.
            </p>
            <p>
              Med tillägget kan arbetsmiljöplanen öppnas i mobilen vid första incheckningen, och
              personen bekräftar att den har tagit del av planen innan incheckningen fortsätter.
              Varje godkännande sparas med namn, företag, tidpunkt och planversion. Gör
              Arbetsmiljöverket en inspektion kan ni visa planen och ladda ner en
              godkännanderapport som underlag. Det hjälper er att visa att planen är tillgänglig och
              har nått ut till dem som arbetar på bygget. Innehållet i planen och arbetsmiljöarbetet
              på plats ansvarar byggherren och BAS-P/BAS-U fortfarande för.
            </p>
            <p>
              När projektet avslutas finns tidigare registreringar kvar för uppföljning och export.
              Projektansvarig kan därmed skilja på pågående och avslutade arbetsplatser utan att
              förlora den historik som ska sparas. Samma arbetssätt fungerar i mobil, surfplatta och
              dator, så kontoret och arbetsplatsen ser samma aktuella information.
            </p>
            <p>
              Om någon glömmer att checka ut kan en behörig projektansvarig rätta registreringen så
              att liggaren speglar den faktiska närvaron. Alla personer samlas under rätt företag och
              datum, vilket gör daglig kontroll och senare uppföljning enklare. Det finns ingen gräns
              för hur många arbetare eller underentreprenörer som kan registreras i ett aktivt
              projekt, och samma QR-skylt används av hela arbetslaget.
            </p>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}

function BrandSwitch() {
  const { brand } = Route.useLoaderData();
  const [previewSite, setPreviewSite] = usePizzaState<string | null>(null);
  usePizzaEffect(() => {
    setPreviewSite(readPreviewSite());
  }, []);
  const effective = previewSite ?? brand;
  if (effective === "personalloggen") return <LoggenFunktion />;
  return effective === "pizza" ? <PizzaFunktion /> : <FunktionPage />;
}
