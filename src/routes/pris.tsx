import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, X, ShieldCheck, Wallet, Smartphone, FileDown, Users, Clock, ArrowRight, Plug } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";

export const Route = createFileRoute("/pris")({
  head: () => ({
    meta: [
      { title: "Pris och paketering – 249 kr/mån per projekt | Byggliggaren" },
      {
        name: "description",
        content:
          "Transparent prissättning för digital personalliggare: 249 kr/mån (exkl. moms) per aktivt projekt. Allt ingår – obegränsat antal personer, QR-incheckning, automatisk utcheckning, export och integrationer mot löne- och fakturasystem. Ingen uppstartsavgift, ingen bindningstid.",
      },
      {
        name: "keywords",
        content:
          "personalliggare pris, digital personalliggare pris, elektronisk personalliggare kostnad, personalliggare paketering, personalliggare abonnemang, personalliggare utan bindningstid, automatisk utcheckning personalliggare, personalliggare integration lönesystem, personalliggare fakturasystem",
      },
      { property: "og:title", content: "Pris och paketering – 249 kr/mån per projekt" },
      {
        property: "og:description",
        content:
          "Ett pris, allt ingår. 249 kr/mån exkl. moms per aktivt projekt. QR-incheckning, automatisk utcheckning, export och integrationer mot löne- och fakturasystem ingår.",
      },
      { property: "og:url", content: "https://byggliggaren.com/pris" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Pris och paketering – Byggliggaren" },
      {
        name: "twitter:description",
        content: "249 kr/mån exkl. moms per aktivt projekt. Allt ingår, ingen bindningstid.",
      },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/pris" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Product",
          name: "Byggliggaren – digital personalliggare",
          description:
            "Elektronisk personalliggare för byggarbetsplatser. QR-incheckning i mobilen, automatisk utcheckning, app och webb, export till CSV, PDF och Skatteverkets XML-format samt integrationer mot löne- och fakturasystem.",
          brand: { "@type": "Brand", name: "Byggliggaren" },
          offers: {
            "@type": "Offer",
            price: "249",
            priceCurrency: "SEK",
            availability: "https://schema.org/InStock",
            url: "https://byggliggaren.com/pris",
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: "249",
              priceCurrency: "SEK",
              valueAddedTaxIncluded: false,
              billingIncrement: 1,
              unitText: "aktivt projekt per månad",
            },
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
              name: "Vad kostar Byggliggaren?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "249 kr per månad exklusive moms (311,25 kr inkl. moms) per aktivt byggprojekt. Obegränsat antal personer, företag och underentreprenörer ingår.",
              },
            },
            {
              "@type": "Question",
              name: "Finns det någon uppstartsavgift eller bindningstid?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Nej. Ingen uppstartsavgift, ingen licenskostnad per användare och ingen bindningstid. Du betalar bara för de månader projektet är aktivt och kan avaktivera när som helst.",
              },
            },
            {
              "@type": "Question",
              name: "Kostar det extra att lägga till underentreprenörer eller fler arbetare?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Nej. Priset är per projekt, inte per person. Du kan lägga till hur många företag och arbetare du vill utan extra kostnad.",
              },
            },
            {
              "@type": "Question",
              name: "Kostar appen extra?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Nej, appen ingår kostnadsfritt i priset och tjänsten fungerar också direkt i webbläsaren utan installation.",
              },
            },
            {
              "@type": "Question",
              name: "Vad händer när projektet är klart?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Du avaktiverar projektet och betalningen upphör. Liggaren och alla incheckningar sparas i två år enligt lagkravet och kan exporteras när som helst.",
              },
            },
            {
              "@type": "Question",
              name: "Hur fungerar automatisk utcheckning?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Byggliggaren har en inbyggd säkerhetskontroll som ser till att glömda incheckningar inte ligger kvar över natten. Du ställer själv in rutiner per veckodag så att närvaroliggaren alltid speglar verkligheten.",
              },
            },
            {
              "@type": "Question",
              name: "Kan Byggliggaren integreras med löne- eller fakturasystem?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Ja. Byggliggaren har färdiga kopplingar mot populära löne- och fakturasystem, bland annat Fortnox. Arbetade timmar och underlag kan överföras så att du slipper mata in dem manuellt. Fler integrationer läggs löpande till.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: PrisPage,
});

function PrisPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <div className="mx-auto max-w-5xl px-4 py-10 md:py-14">
          {/* Hero */}
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
              <Wallet className="h-3.5 w-3.5" />
              Transparent prissättning · inga dolda avgifter
            </div>
            <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
              Pris och paketering
            </h1>
            <p className="mt-4 text-lg text-muted-foreground">
              Ett paket, ett pris. Du betalar 249 kr per månad och aktivt byggprojekt (exkl. moms) –
              allt som behövs för att uppfylla Skatteverkets krav ingår. Inga uppstartsavgifter,
              inga licenser per användare och ingen bindningstid.
            </p>
            <div className="mt-5">
              <ProjectCounter />
            </div>
          </div>

          {/* Price card */}
          <section className="mt-8 grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-4">
            <div className="rounded-2xl border-2 border-primary/30 bg-primary/5 p-6">
              <div className="text-sm font-semibold text-primary">Byggliggaren Komplett</div>
              <div className="mt-3 flex items-end gap-2">
                <span className="text-4xl md:text-5xl font-bold tracking-tight">249 kr</span>
                <span className="pb-1 text-sm text-muted-foreground">/mån</span>
              </div>
              <div className="mt-1 text-sm text-muted-foreground">
                per aktivt projekt · exkl. moms (311,25 kr inkl. moms)
              </div>
              <ul className="mt-5 space-y-2">
                <Row text="Obegränsat antal personer" />
                <Row text="Obegränsat antal företag och underentreprenörer" />
                <Row text="App och webb – ingen installation krävs" />
                <Row text="Export till CSV, PDF och Skatteverkets XML" />
                <Row text="Molnlagring i 2 år enligt lagkravet" />
                <Row text="Support via e-post" />
              </ul>
              <div className="mt-6">
                <CtaPill to="/login" className="activate-pulse">Starta ett projekt</CtaPill>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Månadsvis debitering så länge projektet är aktivt. Avaktivera när du vill.
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6">
              <h2 className="text-lg font-semibold">Så räknar du</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Kostnaden följer dina projekt – inte din personalstyrka. Har du tre arbetsplatser
                igång samtidigt betalar du för tre, och när en avslutas slutar den kosta.
              </p>
              <div className="mt-4 divide-y divide-border rounded-lg border border-border overflow-hidden">
                <CalcRow projects="1 aktivt projekt" price="249 kr/mån" />
                <CalcRow projects="3 aktiva projekt" price="747 kr/mån" />
                <CalcRow projects="5 aktiva projekt" price="1 245 kr/mån" />
                <CalcRow projects="10 aktiva projekt" price="2 490 kr/mån" />
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Priser exkl. moms. Har du fler än tio samtidiga projekt?{" "}
                <a href="mailto:info@byggliggaren.com" className="text-primary hover:underline">
                  Kontakta oss
                </a>{" "}
                för volympris.
              </p>
            </div>
          </section>

          {/* What's included */}
          <h2 className="text-2xl font-semibold mt-14">Det här ingår i priset</h2>
          <p className="mt-2 text-muted-foreground max-w-2xl">
            Ingen funktionsuppdelning i brons, silver och guld. Alla kunder får samma kompletta
            tjänst från första dagen.
          </p>
          <section className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card icon={<Smartphone className="h-5 w-5" />} title="QR-incheckning i mobilen">
              Arbetarna skannar QR-koden på plats och checkar in på några sekunder. Ingen app-
              installation, ingen kortläsare och inget kortsystem behövs.
            </Card>
            <Card icon={<Users className="h-5 w-5" />} title="Obegränsat antal personer">
              Lägg till hela arbetslaget och alla underentreprenörer utan extra licenskostnad.
              Team kan återanvändas mellan projekt.
            </Card>
            <Card icon={<ShieldCheck className="h-5 w-5" />} title="Möter Skatteverkets krav">
              Liggaren innehåller de uppgifter lagen kräver och kan visas direkt vid kontrollbesök.
            </Card>
            <Card icon={<FileDown className="h-5 w-5" />} title="Export och rapporter">
              CSV för lön och uppföljning, PDF för dokumentation och XML i Skatteverkets format.
            </Card>
            <Card icon={<Clock className="h-5 w-5" />} title="Automatisk utcheckning">
              En inbyggd säkerhetskontroll ser till att glömda inloggningar inte ligger kvar över
              natten. Du sätter själv reglerna per veckodag så att närvaroliggaren alltid speglar
              verkligheten.
            </Card>
            <Card icon={<Wallet className="h-5 w-5" />} title="Kvitto och faktura varje månad">
              Kvitto skapas automatiskt vid varje debitering och finns samlat i ditt konto.
            </Card>
            <Card icon={<Plug className="h-5 w-5" />} title="Integrationer mot löne- och fakturasystem">
              Färdiga kopplingar mot populära system – bland annat Fortnox. Arbetade timmar och
              underlag kan överföras utan manuell dubbelarbete. Fler integrationer läggs löpande
              till.
            </Card>
          </section>

          {/* Not included / no hidden costs */}
          <h2 className="text-2xl font-semibold mt-14">Det här betalar du aldrig för</h2>
          <section className="mt-6 grid sm:grid-cols-2 gap-3">
            <NoRow text="Uppstarts- eller installationsavgift" />
            <NoRow text="Licens per användare eller arbetare" />
            <NoRow text="Bindningstid eller årsavtal" />
            <NoRow text="Avgift för appen – den ingår" />
            <NoRow text="Hårdvara, kortläsare eller ID06-kort" />
            <NoRow text="Extra kostnad för export till Skatteverket" />
          </section>

          {/* Comparison */}
          <h2 className="text-2xl font-semibold mt-14">Så skiljer sig prismodellen</h2>
          <div className="mt-4 overflow-hidden rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left">
                <tr>
                  <th className="p-3 font-semibold">&nbsp;</th>
                  <th className="p-3 font-semibold">Byggliggaren</th>
                  <th className="p-3 font-semibold text-muted-foreground">Typisk aktör</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                <CompareRow label="Prismodell" ours="249 kr/mån per aktivt projekt" theirs="Grundabonnemang + tillägg" />
                <CompareRow label="Uppstartsavgift" ours="0 kr" theirs="Vanligt förekommande" />
                <CompareRow label="Bindningstid" ours="Ingen" theirs="Ofta 12 månader" />
                <CompareRow label="Antal personer" ours="Obegränsat" theirs="Ofta stafflat pris" />
                <CompareRow label="Hårdvara" ours="Behövs inte" theirs="Läsare/terminal vanligt" />
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Jämförelsen beskriver vanliga upplägg i branschen. Kontrollera alltid aktuella villkor
            hos respektive leverantör. Se även vår{" "}
            <Link to="/jamfor" className="text-primary hover:underline">
              detaljerade jämförelse
            </Link>
            .
          </p>

          {/* FAQ */}
          <h2 className="text-2xl font-semibold mt-14">Vanliga frågor om priset</h2>
          <div className="mt-4 space-y-4">
            <Faq q="Vad kostar Byggliggaren?">
              249 kr per månad exklusive moms (311,25 kr inkl. moms) per aktivt byggprojekt.
              Obegränsat antal personer, företag och underentreprenörer ingår.
            </Faq>
            <Faq q="Finns det någon uppstartsavgift eller bindningstid?">
              Nej. Ingen uppstartsavgift, ingen licenskostnad per användare och ingen bindningstid.
              Du betalar bara för de månader projektet är aktivt.
            </Faq>
            <Faq q="Kostar det extra med fler arbetare eller underentreprenörer?">
              Nej. Priset är per projekt, inte per person. Lägg till hur många företag och arbetare
              du vill.
            </Faq>
            <Faq q="Kostar appen extra?">
              Nej, appen ingår kostnadsfritt och tjänsten fungerar även direkt i webbläsaren.
            </Faq>
            <Faq q="Vad händer när projektet är klart?">
              Du avaktiverar projektet och debiteringen upphör. Liggaren sparas i två år enligt
              lagkravet och kan exporteras när som helst.
            </Faq>
            <Faq q="Hur fungerar automatisk utcheckning?">
              Byggliggaren har en inbyggd säkerhetskontroll som ser till att glömda inloggningar inte
              ligger kvar över natten. Du ställer själv in rutiner per veckodag så att närvaron alltid
              speglar verkligheten.
            </Faq>
            <Faq q="Kan Byggliggaren integreras med löne- eller fakturasystem?">
              Ja. Vi har färdiga kopplingar mot populära system, bland annat Fortnox. Arbetade timmar
              och underlag kan överföras så att du slipper mata in dem manuellt. Fler integrationer
              läggs löpande till.
            </Faq>
          </div>

          {/* CTA */}
          <div className="mt-12 p-6 rounded-xl border border-border bg-card">
            <h2 className="text-xl font-semibold">Igång på fem minuter</h2>
            <p className="mt-2 text-muted-foreground">
              Skapa projektet, skriv ut QR-koden och låt arbetarna checka in. 249 kr/mån exkl. moms
              per aktivt projekt.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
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
          </div>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}

function Row({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <Check className="h-3 w-3" />
      </span>
      <span>{text}</span>
    </li>
  );
}

function NoRow({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 text-sm rounded-lg border border-border bg-card p-3">
      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <X className="h-3 w-3" />
      </span>
      <span className="text-muted-foreground">{text}</span>
    </div>
  );
}

function Card({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="border border-border rounded-xl bg-card p-4">
      <div className="flex items-center gap-2 text-primary">
        {icon}
        <span className="font-semibold text-foreground text-sm">{title}</span>
      </div>
      <p className="mt-2 text-sm text-muted-foreground leading-snug">{children}</p>
    </div>
  );
}

function CalcRow({ projects, price }: { projects: string; price: string }) {
  return (
    <div className="flex items-center justify-between px-3 py-2 text-sm bg-background">
      <span className="text-muted-foreground">{projects}</span>
      <span className="font-semibold">{price}</span>
    </div>
  );
}

function CompareRow({ label, ours, theirs }: { label: string; ours: string; theirs: string }) {
  return (
    <tr>
      <td className="p-3 font-medium">{label}</td>
      <td className="p-3">{ours}</td>
      <td className="p-3 text-muted-foreground">{theirs}</td>
    </tr>
  );
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <h3 className="font-semibold">{q}</h3>
      <p className="mt-1.5 text-sm text-muted-foreground">{children}</p>
    </div>
  );
}
