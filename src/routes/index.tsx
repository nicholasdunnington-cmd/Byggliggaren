import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ArrowRight, ShieldCheck, Zap, Wallet } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import heroQrCheckin from "@/assets/hero-qr-checkin.jpeg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Byggliggaren - Den enkla och smidiga personalliggaren" },
      {
        name: "description",
        content:
          "Enkel och billig digital personalliggare för byggföretag och entreprenörer. Uppfyll Skatteverkets krav direkt i mobilen — ingen app, ingen installation. 199 kr/mån per projekt.",
      },
      {
        name: "keywords",
        content:
          "digital personalliggare, personalliggare bygg, elektronisk personalliggare, byggpersonalliggare, personalliggare skatteverket, digital byggliggare, personalliggare byggarbetsplats, personalliggare entreprenad, personalliggare app, personalliggare online, id06 personalliggare, närvaroregistrering bygg, personalliggare för byggföretag, molnbaserad personalliggare, personalliggare i mobilen",
      },
      { property: "og:title", content: "Byggliggaren - Den enkla och smidiga personalliggaren" },
      {
        property: "og:description",
        content:
          "Enkel och billig digital personalliggare för byggföretag. Uppfyll Skatteverkets krav på under fem minuter — direkt i mobilen.",
      },
      { property: "og:url", content: "https://byggliggaren.com/" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Byggliggaren",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web, iOS, Android",
          description:
            "Digital personalliggare för byggbranschen. Webbaserad personalliggare som uppfyller Skatteverkets krav. Incheckning via QR-kod i mobilen — ingen installation.",
          offers: {
            "@type": "Offer",
            price: "199",
            priceCurrency: "SEK",
            description: "199 kr per månad och projekt",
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
              name: "Vad är en digital personalliggare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "En digital personalliggare är en elektronisk närvarolista för byggarbetsplatser. Alla på plats checkar in och ut digitalt, och uppgifterna sparas så att Skatteverket kan kontrollera dem.",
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
                text: "199 kr per månad och aktivt projekt. Obegränsat antal personer och företag ingår. Säg upp när du vill.",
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
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="h-screen flex flex-col bg-background">
      <MarketingHeader />

      <main className="md:flex-1 flex items-start md:items-center overflow-hidden">
        <div className="mx-auto max-w-6xl w-full px-4 pt-2 pb-1 md:py-1 grid md:grid-cols-2 gap-6 md:gap-10 md:items-center">
          <div>
            <img
              src={heroQrCheckin}
              alt="Byggarbetare checkar in på byggarbetsplats via QR-kod med Byggliggaren"
              className="mb-2 w-full rounded-lg border border-border object-cover aspect-[16/9]"
              loading="eager"
            />
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-2">
              <ShieldCheck className="h-3.5 w-3.5" />
              Uppfyller Skatteverkets krav
            </div>
            <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-[1.05]">
              Digital personalliggare för byggbranschen.
            </h1>
            <p className="mt-2 md:mt-4 text-base md:text-lg text-muted-foreground leading-snug">
              Sveriges smidigaste elektroniska personalliggare för mindre byggprojekt. Uppfyll Skatteverkets krav direkt i mobilen — QR-kod på plats, incheckning på fem sekunder.
            </p>

            <div className="mt-3 md:mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90"
              >
                Starta ett projekt
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/krav" className="text-sm font-medium text-primary hover:underline">
                Se Skatteverkets krav →
              </Link>
            </div>

            <p className="mt-1 md:mt-2 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">199 kr/månad per projekt.</span> Säg upp när du vill.
            </p>

          </div>

          <div className="hidden md:block border border-border rounded-lg bg-card p-7">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Varför viktigt?</h2>
            <ul className="mt-4 space-y-3.5">
              <Feature icon={<ShieldCheck className="h-5 w-5" />} title="Lagkrav från Skatteverket">
                Krav på alla byggarbetsplatser där byggkostnaden överstiger fyra prisbasbelopp. Vite vid kontroll utan elektronisk liggare.
              </Feature>
              <Feature icon={<Zap className="h-5 w-5" />} title="Igång på fem minuter">
                Skapa projektet, lägg till företag och personer, skriv ut QR-koden. Klart.
              </Feature>
              <Feature icon={<Wallet className="h-5 w-5" />} title="199 kr per projekt och månad">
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

      <footer className="border-t border-border py-3 text-center text-xs text-muted-foreground">
        <blockquote className="italic text-sm text-foreground mb-1">”Den enkla och smidiga personalliggaren”</blockquote>
        <div>Valverick AB · 559573-1869 · Stockholm, Sverige</div>
        <div className="mt-1 flex justify-center gap-3 text-[11px] text-muted-foreground/70">
          <Link to="/gdpr" className="hover:text-foreground hover:underline">GDPR</Link>
          <span>·</span>
          <Link to="/terms" className="hover:text-foreground hover:underline">Användarvillkor</Link>
        </div>
      </footer>


    </div>
  );
}

function Feature({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <div className="text-primary mt-0.5 shrink-0">{icon}</div>
      <div>
        <div className="font-medium text-sm">{title}</div>
        <div className="text-sm text-muted-foreground leading-snug">{children}</div>
      </div>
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
