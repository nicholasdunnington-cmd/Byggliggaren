import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck, Check } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";

export const Route = createFileRoute("/personalliggare-bygg")({
  head: () => ({
    meta: [
      { title: "Personalliggare bygg – elektronisk lösning" },
      {
        name: "description",
        content:
          "Personalliggare bygg som uppfyller Skatteverkets krav. Elektronisk personalliggare för byggarbetsplatser — QR-incheckning, ingen app, 249 kr/mån per projekt.",
      },
      { property: "og:title", content: "Personalliggare bygg – elektronisk personalliggare" },
      {
        property: "og:description",
        content:
          "Elektronisk personalliggare för byggarbetsplatser. Uppfyller Skatteverkets krav på fem minuter.",
      },
      { property: "og:url", content: "https://byggliggaren.com/personalliggare-bygg" },
      { property: "og:type", content: "article" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/personalliggare-bygg" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "När behövs personalliggare på bygge?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Personalliggare bygg krävs när den totala byggkostnaden på arbetsplatsen överstiger fyra prisbasbelopp (cirka 234 000 kr 2025).",
              },
            },
            {
              "@type": "Question",
              name: "Vad är krav på personalliggare bygg?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Liggaren ska vara elektronisk, innehålla namn, personnummer och arbetsgivare för alla på plats, registreras i realtid, kunna visas direkt vid Skatteverkets kontroll och sparas i två år.",
              },
            },
            {
              "@type": "Question",
              name: "Vad kostar en personalliggare bygg-app?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Byggliggaren kostar 249 kr per månad och aktivt projekt. Obegränsat antal personer och företag ingår. Säg upp när du vill.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: PersonalliggareByggPage,
});

function PersonalliggareByggPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <ShieldCheck className="h-3.5 w-3.5" />
            Uppfyller Skatteverkets krav i byggbranschen
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Personalliggare bygg – elektronisk personalliggare för byggarbetsplatser
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Byggliggaren är en personalliggare för bygg som uppfyller Skatteverkets krav på elektronisk
            personalliggare i byggbranschen. Gjord för mindre byggprojekt — enkelt, billigt och utan app.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to="/login" className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90">
              Starta ett byggprojekt
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/krav" className="text-sm font-medium text-primary hover:underline">
              Skatteverkets krav →
            </Link>
          </div>

          <h2 className="text-2xl font-semibold mt-12">Krav på personalliggare i byggbranschen</h2>
          <p className="mt-3 text-muted-foreground">
            Sedan 2016 ska personalliggare på byggarbetsplatser vara elektronisk. Reglerna gäller för alla
            byggprojekt där den totala byggkostnaden överstiger fyra prisbasbelopp. 2027 skärps kraven
            ytterligare för att motverka svartarbete i byggbranschen.
          </p>
          <ul className="mt-3 space-y-2">
            <Row text="Elektronisk liggare — pappersliggare är inte tillåten i byggbranschen" />
            <Row text="Alla på byggarbetsplatsen ska registreras: namn, personnummer, arbetsgivare" />
            <Row text="In- och utcheckning sker i realtid" />
            <Row text="Liggaren ska kunna visas direkt vid Skatteverkets kontroll" />
            <Row text="Kontrollavgift på 12 500 kr per kontroll om liggaren saknas" />
          </ul>

          <h2 className="text-2xl font-semibold mt-10">Personalliggare bygg-app eller webb?</h2>
          <p className="mt-3 text-muted-foreground">
            Byggliggaren är webbaserad — du slipper installera en app på varje mobil. Arbetarna skannar bara
            QR-koden på plats, fyller i namn och företag, och är incheckade på fem sekunder. Fungerar lika bra
            på Android som iPhone.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Så fungerar Byggliggaren för bygg</h2>
          <ol className="mt-3 space-y-3 list-decimal list-inside text-muted-foreground">
            <li><span className="text-foreground font-medium">Skapa projektet</span> — lägg till adress och byggherre.</li>
            <li><span className="text-foreground font-medium">Skriv ut QR-koden</span> — sätt upp på byggarbetsplatsen.</li>
            <li><span className="text-foreground font-medium">Arbetarna checkar in</span> — skannar QR med mobilen.</li>
            <li><span className="text-foreground font-medium">Visa upp vid kontroll</span> — live-vy och export till Skatteverket.</li>
          </ol>

          <h2 className="text-2xl font-semibold mt-10">Stämpla in och ut på byggarbetsplatsen</h2>
          <p className="mt-3 text-muted-foreground">
            I Byggliggaren stämplar hantverkare in och ut på byggarbetsplatsen genom att skanna QR-koden och
            välja sitt namn — färdigt på under fem sekunder. Du kan även använda GPS-incheckning och
            geo-fencing så att en person bara kan checka in när hen faktiskt är på plats. Systemet fungerar
            även för utländska arbetare med stöd för 25+ språk i incheckningsflödet.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Export och kontroll – XML, Excel och PDF</h2>
          <p className="mt-3 text-muted-foreground">
            All data lagras strukturerat och kan exporteras direkt till Skatteverket. Du kan exportera
            personalliggaren som XML enligt Skatteverkets format, som Excel/CSV för bokföring, eller som
            PDF för utskrift vid kontrollbesök. Personalliggaren lagras säkert i molnet och sparas i flera
            år efter projektets slut — utan att du behöver tänka på backuper.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Pris – billig personalliggare bygg utan bindningstid</h2>
          <p className="mt-3 text-muted-foreground">
            <span className="font-semibold text-foreground">249 kr per månad och aktivt projekt.</span> Inga
            startavgifter, ingen bindningstid och inget årsabonnemang. Obegränsat antal personer och företag
            per projekt. Letar du efter en gratis personalliggare-app eller en personalliggare utan
            abonnemang och kort som ID06? Byggliggaren är det billigaste sättet att komma igång med en
            elektronisk personalliggare snabbt — du betalar bara för byggprojekt som faktiskt pågår.
          </p>


          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold">Kom igång med personalliggare bygg</h2>
            <p className="mt-2 text-muted-foreground">
              Skapa ditt första byggprojekt på under fem minuter och uppfyll Skatteverkets krav direkt.
            </p>
            <Link to="/login" className="mt-4 inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90">
              Starta ett byggprojekt
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}

function Row({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      <Check className="h-4 w-4 text-success shrink-0 mt-0.5" />
      <span>{text}</span>
    </li>
  );
}
