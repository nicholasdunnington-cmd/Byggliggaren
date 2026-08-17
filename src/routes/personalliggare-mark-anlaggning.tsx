import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Check, Truck, Hammer, ArrowRight } from "lucide-react";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingFooter } from "@/components/MarketingFooter";
import { CtaPill } from "@/components/CtaPill";
import { ProjectCounter } from "@/components/ProjectCounter";

export const Route = createFileRoute("/personalliggare-mark-anlaggning")({
  head: () => ({
    meta: [
      { title: "Personalliggare för mark, anläggning och rivning | Byggliggaren" },
      {
        name: "description",
        content:
          "Elektronisk personalliggare för markentreprenad, anläggning, grävfirma, rivning och snickeri. QR-incheckning i mobilen – uppfyller Skatteverkets krav. 249 kr/mån per projekt.",
      },
      {
        name: "keywords",
        content:
          "personalliggare mark, elektronisk personalliggare mark, elektronisk personalliggare mark, personalliggare markentreprenad, elektronisk personalliggare markentreprenad, personalliggare markarbete, personalliggare anläggning, elektronisk personalliggare anläggning, elektronisk personalliggare anläggning, personalliggare grävfirma, personalliggare rivning, elektronisk personalliggare rivning, personalliggare snickeri, personalliggare snickare, personalliggare hantverkare, personalliggare entreprenad, personalliggare byggprojekt",
      },
      { property: "og:title", content: "Personalliggare för mark, anläggning och rivning" },
      {
        property: "og:description",
        content:
          "Elektronisk personalliggare för markentreprenad, anläggning, grävfirmor, rivning och snickeri. QR-incheckning i mobilen – utan app-installation.",
      },
      { property: "og:url", content: "https://byggliggaren.com/personalliggare-mark-anlaggning" },
      { property: "og:type", content: "article" },
    ],
    links: [{ rel: "canonical", href: "https://byggliggaren.com/personalliggare-mark-anlaggning" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: [
            {
              "@type": "Question",
              name: "Krävs personalliggare på markarbeten och anläggningsprojekt?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Ja. Personalliggare krävs på alla byggarbetsplatser där den totala byggkostnaden överstiger fyra prisbasbelopp — det inkluderar markentreprenad, anläggning, grävning och rivning, inte bara husbyggen.",
              },
            },
            {
              "@type": "Question",
              name: "Fungerar en elektronisk personalliggare för grävfirmor och rivningsföretag?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Ja. Byggliggaren har inga begränsningar på entreprenadtyp. Grävfirmor, rivningsentreprenörer, markanläggare och snickerier använder samma QR-flöde som traditionella byggföretag.",
              },
            },
            {
              "@type": "Question",
              name: "Hur hanterar man personalliggare när arbetsplatsen är utomhus?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "QR-koden sätts upp vid arbetsplatsens infart, i bodkontoret eller på en skylt. Arbetarna skannar med sin mobil och checkar in — inget kortsystem, ingen kortläsare, ingen strömförsörjning krävs.",
              },
            },
          ],
        }),
      },
    ],
  }),
  component: PersonalliggareMarkPage,
});

function PersonalliggareMarkPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <MarketingHeader />
      <main className="flex-1">
        <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">
            <Truck className="h-3.5 w-3.5" />
            Mark · Anläggning · Rivning · Snickeri
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Personalliggare för mark, anläggning och rivning
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Byggliggaren är en digital och elektronisk personalliggare byggd för alla typer av
            entreprenader — markentreprenad, anläggning, grävfirma, rivning, snickeri och
            hantverkare. QR-incheckning i mobilen, ingen app krävs, uppfyller Skatteverkets krav.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <CtaPill to="/login" className="activate-pulse">Starta ett projekt</CtaPill>
            <Link to="/krav" className="text-sm font-medium text-primary hover:underline">
              Se Skatteverkets krav →
            </Link>
          </div>
          <div className="mt-4"><ProjectCounter /></div>

          <section className="mt-10 grid sm:grid-cols-3 gap-4">
            <Card icon={<Truck className="h-5 w-5" />} title="Mark & anläggning">
              Fungerar utomhus, i grustag, på vägbyggen — där QR-koden sätts spelar ingen roll.
            </Card>
            <Card icon={<Hammer className="h-5 w-5" />} title="Rivning & snickeri">
              Snabb incheckning utan kortläsare — även när arbetslaget varierar dagligen.
            </Card>
            <Card icon={<ShieldCheck className="h-5 w-5" />} title="Möter Skatteverkets krav">
              XML-export i Skatteverkets format finns tillgänglig direkt vid kontrollbesök.
            </Card>
          </section>

          <h2 className="text-2xl font-semibold mt-12">Personalliggare för markentreprenad och anläggning</h2>
          <p className="mt-3 text-muted-foreground">
            Skatteverkets krav på personalliggare gäller <em>hela byggbranschen</em> — inte bara
            husbyggen. Markentreprenad, anläggningsarbete, vägbyggen, VA-arbeten och grävfirmor
            omfattas på samma sätt som traditionella byggprojekt så snart totalkostnaden
            passerar fyra prisbasbelopp.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Personalliggare för rivningsentreprenörer</h2>
          <p className="mt-3 text-muted-foreground">
            Rivningsprojekt har ofta stora arbetslag som växlar mellan olika underentreprenörer.
            Byggliggarens QR-flöde är byggt för det: ingen individuell app-installation, ingen
            engångsregistrering — arbetaren skannar och är inne på tre sekunder även om det är
            första gången på just den arbetsplatsen.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Personalliggare för snickeri och hantverkare</h2>
          <p className="mt-3 text-muted-foreground">
            Många snickerier och små hantverksfirmor drar sig för digital personalliggare för att
            "det är för krångligt". Byggliggaren löser det med ett flöde där enmansföretagaren
            själv skapar projektet på fem minuter — och där kunden/byggherren kan bjudas in i
        efterhand utan extra kostnad.
          </p>
          <ul className="mt-3 space-y-2">
            <Row text="Personalliggare mark, anläggning och infrastruktur" />
            <Row text="Personalliggare grävfirma och maskinentreprenör" />
            <Row text="Personalliggare rivning och saneringsarbeten" />
            <Row text="Personalliggare snickeri, tillbyggnader och renoveringar" />
          </ul>

          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold">Kom igång med mark- eller anläggningsprojektet</h2>
            <p className="mt-2 text-muted-foreground">
              Skapa projekt, skriv ut QR-koden, klart. 249 kr/mån per aktivt projekt.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Link to="/login" className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-md font-semibold hover:bg-primary/90">
                Starta ett projekt
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/personalliggare-bygg" className="text-sm font-medium text-primary hover:underline">
                Personalliggare bygg – komplett guide →
              </Link>
            </div>
          </div>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}

function Card({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="border border-border rounded-lg bg-card p-4">
      <div className="flex items-center gap-2 text-primary">{icon}<span className="font-semibold text-foreground text-sm">{title}</span></div>
      <p className="mt-2 text-sm text-muted-foreground leading-snug">{children}</p>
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
