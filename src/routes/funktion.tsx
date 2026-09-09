import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";
import { CheckinQr } from "@/components/CheckinQr";
import funktionSteps from "@/assets/funktion-steps.webp";
import logo from "@/assets/logo.webp";

export const Route = createFileRoute("/funktion")({
  head: () => ({
    meta: [
      { title: "Så fungerar Byggliggaren – 4 enkla steg | Personalliggare" },
      {
        name: "description",
        content:
          "Så här fungerar Byggliggaren – den smidiga personalliggaren i webbläsare eller app. App ingår kostnadsfritt i priset · fungerar direkt i webbläsaren. Skapa projekt, skriv ut QR-kod, checka in med mobilen och följ närvaro live. Valfri platsloggning ingår. Uppfyller Skatteverkets krav på fem minuter.",
      },
      { property: "og:title", content: "Så fungerar Byggliggaren – 4 enkla steg" },
      {
        property: "og:description",
        content:
          "Den smidiga personalliggaren – i webbläsare eller app. App ingår kostnadsfritt i priset · fungerar direkt i webbläsaren. Skapa projekt, skriv ut QR-kod, checka in med mobilen och följ närvaro live.",
      },
      { property: "og:url", content: "https://byggliggaren.com/funktion" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/funktion" }],
    scripts: [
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
              text: "Arbetarna skannar QR-koden, väljer företag och checkar in på under fem sekunder. Stöd för 25+ språk.",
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
  component: FunktionPage,
});

function FunktionPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-10 md:py-14">
        <h1 className="text-2xl md:text-4xl font-semibold tracking-tight text-center">
          Så fungerar Byggliggaren
        </h1>
        <p className="mt-3 text-base md:text-lg leading-relaxed text-muted-foreground text-center max-w-xl mx-auto">
          Fyra enkla steg. Ingen installation, ingen krånglig onboarding — du är igång på fem minuter.
        </p>

        <div className="mt-10">
          <img
            src={funktionSteps}
            alt="Så fungerar Byggliggaren i fyra steg: skapa projektet, skriv ut QR-koden, checka in med mobilen, följ närvaro och exportera."
            className="w-full h-auto rounded-xl"
            loading="lazy"
            decoding="async"
            width={1280}
            height={640}
          />
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <CtaPill to="/login" size="lg" className="activate-pulse">Starta ett projekt</CtaPill>
          <span className="text-sm text-muted-foreground">
            299 kr/månad per projekt · säg upp när du vill
          </span>
        </div>
        <div className="mt-3 flex justify-center">
          <ProjectCounter />
        </div>

        <section className="mt-16">
          <h2 className="text-lg md:text-xl font-semibold text-center">
            Så här ser det ut i praktiken
          </h2>

          <div className="mt-8 grid sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
            <div className="border border-border rounded-xl bg-muted/30 p-6 flex flex-col items-center">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-3">
                QR-skylt på arbetsplatsen
              </div>
              <div className="jobsite-wall w-full max-w-[250px] p-4 sm:p-5">
                <div className="relative mx-auto w-full max-w-[200px] aspect-[1/1.414] bg-card border border-border shadow-xl px-5 py-6 flex flex-col items-center">
                  <span aria-hidden="true" className="sign-screw left-2 top-2" />
                  <span aria-hidden="true" className="sign-screw right-2 top-2" />
                  <span aria-hidden="true" className="sign-screw bottom-2 left-2" />
                  <span aria-hidden="true" className="sign-screw bottom-2 right-2" />

                  <img src={logo} alt="Byggliggaren" className="h-7 w-auto object-contain" />
                  <p className="mt-2 text-[8px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Elektronisk personalliggare
                  </p>

                  <div className="mt-4 bg-card p-2 border border-border">
                    <CheckinQr
                      value="https://byggliggaren.com"
                      size={132}
                      withLogo
                      className="block h-auto w-full"
                    />
                  </div>

                  <p className="mt-4 text-[11px] font-bold uppercase text-card-foreground">
                    Skanna för in-/utcheckning
                  </p>
                  <p className="mt-auto text-[8px] text-muted-foreground">byggliggaren.com</p>
                  <div aria-hidden="true" className="sign-glare absolute inset-0 pointer-events-none" />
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
                Öppnas i mobilen direkt via QR-koden — hantverkare behöver ingen app och stöd finns på 25 olika språk
              </p>
            </div>
          </div>
        </section>

        <section className="mt-16">
          <h2 className="text-lg md:text-xl font-semibold text-center">
            Fler funktioner som ingår
          </h2>
          <div className="mt-8 grid sm:grid-cols-2 gap-6 max-w-3xl mx-auto">
            <div className="border border-border rounded-xl bg-card p-5">
              <h3 className="font-semibold text-sm">Valfri platsloggning</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-snug">
                Som projektägare kan du slå på platsloggning så att arbetarens position sparas vid
                incheckning. Positionen visas sedan i historiken utan att blockera inloggningen.
              </p>
            </div>
            <div className="border border-border rounded-xl bg-card p-5">
              <h3 className="font-semibold text-sm">Automatisk utcheckning</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-snug">
                Ställ in per veckodag när alla senast ska loggas ut. En säkerhetskontroll ser till
                att glömda incheckningar inte ligger kvar över natten.
              </p>
            </div>
          </div>
        </section>

        <section className="mt-16">
          <h2 className="text-lg md:text-xl font-semibold text-center">
            Vad ingår och vad är tillägg?
          </h2>
          <p className="mt-2 text-sm text-muted-foreground text-center max-w-xl mx-auto">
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
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-success/15 text-success">
                    <Check className="h-3.5 w-3.5" />
                  </span>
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
                  Obligatoriska dokument
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Arbetsmiljöplan, riskbedömning & F-skattebevis redo vid inspektion. 99 kr/mån per
                  projekt (exkl. moms).
                </div>
              </div>
              <div className="flex items-center justify-center py-4">
                <span className="h-1.5 w-1.5 rounded-full bg-border" aria-hidden="true" />
              </div>
              <div className="flex items-center justify-center py-4">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-accent/20 text-brand-accent">
                  <Check className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </div>

          <p className="mt-3 text-xs text-muted-foreground text-center max-w-xl mx-auto">
            Alla priser är exklusive moms. Grundpris: 299 kr/mån per aktivt projekt.
          </p>
        </section>

        <div className="mt-14 flex flex-col sm:flex-row items-center justify-center gap-4">
          <CtaPill to="/login" size="lg" className="activate-pulse">Starta ett projekt</CtaPill>
          <span className="text-sm text-muted-foreground">
            299 kr/månad per projekt · säg upp när du vill
          </span>
        </div>
        <div className="mt-3 flex justify-center">
          <ProjectCounter />
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
