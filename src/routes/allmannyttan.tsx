import { createFileRoute, notFound } from "@tanstack/react-router";
import { QrCode, FileText, ShieldCheck, Smartphone, CalendarClock, Building2 } from "lucide-react";
import type { ReactNode } from "react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { QuickStartSignup } from "@/components/QuickStartSignup";
import { getSiteBrand } from "@/lib/site-brand";

const TITLE = "Personalliggare för allmännyttiga bostads- och fastighetsbolag";
const DESC =
  "Elektronisk personalliggare för allmännyttiga bostads- och fastighetsbolag. QR-incheckning, avidentifierade rapporter och aktivering direkt i mobilen. 299 kr/mån.";

export const Route = createFileRoute("/allmannyttan")({
  loader: () => {
    if (getSiteBrand() !== "byggliggaren") throw notFound();
    return null;
  },
  head: () => ({
    meta: [
      { title: "Personalliggare för allmännyttan | Byggliggaren" },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: "https://byggliggaren.com/allmannyttan" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/allmannyttan" }],
  }),
  component: AllmannyttanPage,
});

function Start({ id }: { id: string }) {
  return (
    <section className="rounded-lg border border-border bg-card p-5" aria-labelledby={id}>
      <h2 id={id} className="text-lg font-semibold">Kom igång på en minut</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        299 kr/mån per projekt · exkl. moms · ingen bindningstid
      </p>
      <div className="max-w-md">
        <QuickStartSignup />
      </div>
    </section>
  );
}

function Card({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <div className="flex items-center gap-2 text-primary">{icon}<h3 className="font-semibold text-foreground">{title}</h3></div>
      <p className="mt-2 text-sm text-muted-foreground">{children}</p>
    </div>
  );
}

function AllmannyttanPage() {
  return (
    <div className="min-h-screen bg-background">
      <MarketingHeader maxWidth="max-w-4xl" />
      <main className="mx-auto max-w-4xl px-4 py-10 space-y-12">
        <section>
          <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Building2 className="h-4 w-4" /> Används redan av flera allmännyttiga bostadsbolag
          </p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-semibold tracking-tight">
            Elektronisk personalliggare för allmännyttiga bostads- och fastighetsbolag
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Få koll på vilka som arbetar på era nyproduktioner, stambyten och underhållsprojekt.
            Personalen checkar in med mobilen via QR-kod, liggaren möter Skatteverkets krav och ni får
            färdiga underlag för uppföljning.
          </p>
          <div className="mt-6"><Start id="start-top" /></div>
        </section>

        <section className="grid gap-4 sm:grid-cols-3">
          <Card icon={<QrCode className="h-5 w-5" />} title="Ingen extra utrustning">
            En QR-skylt i etableringen eller trapphuset räcker. Alla på plats checkar in och ut med sin egen mobil.
          </Card>
          <Card icon={<FileText className="h-5 w-5" />} title="Avidentifierade rapporter">
            Sammanställning av antal personer per dag och timme som PDF, för uppföljning och dialog med entreprenörer och arbetsmarknadens parter.
          </Card>
          <Card icon={<ShieldCheck className="h-5 w-5" />} title="Möter Skatteverkets krav">
            Liggaren kan visas digitalt direkt vid en oanmäld kontroll på arbetsplatsen.
          </Card>
        </section>

        <section className="rounded-lg border border-border bg-muted/40 p-6">
          <div className="flex items-center gap-2 text-primary">
            <Smartphone className="h-5 w-5" />
            <h2 className="text-xl font-semibold text-foreground">Aktivera projektet direkt i mobilen</h2>
          </div>
          <p className="mt-2 text-muted-foreground">
            Lägg upp projektet, betala och aktivera på några minuter – direkt från telefonen. Skriv ut
            QR-skylten och bjud in kollegor och entreprenörer utan att behöva sitta vid datorn.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Så fungerar det</h2>
          <ol className="mt-4 grid gap-4 sm:grid-cols-3">
            <li className="rounded-lg border border-border p-5">
              <div className="text-sm text-muted-foreground">Steg 1</div>
              <div className="mt-1 font-semibold">Förbered projektet</div>
              <p className="mt-2 text-sm text-muted-foreground">Lägg upp projektet i förväg och skriv ut QR-skylten inför byggstart.</p>
            </li>
            <li className="rounded-lg border border-border p-5">
              <div className="text-sm text-muted-foreground">Steg 2</div>
              <div className="mt-1 font-semibold">Personalen checkar in</div>
              <p className="mt-2 text-sm text-muted-foreground">Alla på plats scannar koden vid ankomst och hemgång.</p>
            </li>
            <li className="rounded-lg border border-border p-5">
              <div className="text-sm text-muted-foreground">Steg 3</div>
              <div className="mt-1 font-semibold">Följ upp</div>
              <p className="mt-2 text-sm text-muted-foreground">Se närvaron löpande och ta ut PDF-underlag med ett klick.</p>
            </li>
          </ol>
        </section>

        <section>
          <h2 className="text-xl font-semibold">Byggherreansvaret i korthet</h2>
          <p className="mt-2 text-muted-foreground">
            Som byggherre ansvarar ni för att anmäla byggarbetsplatsen till Skatteverket och för att det
            finns utrustning för elektronisk personalliggare på plats – vid nybyggnation, ombyggnad och
            större underhållsarbeten. Varje entreprenör ansvarar för att deras personal registreras.
            Byggliggaren gör det enkelt att uppfylla ert ansvar utan att belasta entreprenörerna.
          </p>
        </section>

        <section className="rounded-lg border border-border p-6">
          <div className="flex items-center gap-2 text-primary">
            <CalendarClock className="h-5 w-5" />
            <h2 className="text-xl font-semibold text-foreground">Pris och villkor</h2>
          </div>
          <ul className="mt-3 space-y-1 text-muted-foreground">
            <li>299 kr/mån per projekt exkl. moms</li>
            <li>Ingen bindningstid och ingen startavgift</li>
            <li>Förbered i förväg – ni betalar bara för tiden projektet är aktivt</li>
            <li>Avsluta när projektet är färdigställt</li>
          </ul>
        </section>

        <Start id="start-bottom" />
      </main>
      <MarketingFooter />
    </div>
  );
}
