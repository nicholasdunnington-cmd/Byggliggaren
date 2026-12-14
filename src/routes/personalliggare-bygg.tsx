import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck, BookOpen } from "lucide-react";
import { SkatteverketSource, SkatteverketLink } from "@/components/SkatteverketSource";
import { MarketingHeader } from "@/components/MarketingHeader";
import { MarketingCheck } from "@/components/MarketingCheck";
import { MarketingFooter } from "@/components/MarketingFooter";
import { Breadcrumbs } from "@/components/Breadcrumbs";


export const Route = createFileRoute("/personalliggare-bygg")({
  head: () => ({
    meta: [
      { title: "Personalliggare bygg – igång på 5 min med QR-kod (299 kr)" },
      {
        name: "description",
        content:
          "Beloppsgräns, ansvar och kontrollavgifter för personalliggare på bygget – och hur du kommer igång med QR-incheckning på 5 minuter. 299 kr/mån per projekt.",
      },
      { property: "og:title", content: "Personalliggare bygg – igång på 5 min med QR-kod (299 kr)" },
      {
        property: "og:description",
        content:
          "Elektronisk personalliggare för byggarbetsplatser. Den smidiga personalliggaren – i webbläsare eller app. App ingår kostnadsfritt i priset · fungerar direkt i webbläsaren. Uppfyller Skatteverkets krav på fem minuter.",
      },
      { property: "og:url", content: "https://byggliggaren.com/personalliggare-bygg" },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],

    links: [{ rel: "canonical", href: "https://byggliggaren.com/personalliggare-bygg" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Byggliggaren", item: "https://byggliggaren.com/" },
            { "@type": "ListItem", position: 2, name: "Personalliggare bygg", item: "https://byggliggaren.com/personalliggare-bygg" },
          ],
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
              name: "När behövs personalliggare på bygge?",
              acceptedAnswer: {
                "@type": "Answer",
                text: "Personalliggare bygg krävs normalt när byggkostnaden överstiger fyra prisbasbelopp (236 800 kr 2026), om inget undantag gäller.",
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
                text: "Byggliggaren kostar 299 kr per månad och aktivt projekt. Obegränsat antal personer och företag ingår. Säg upp när du vill.",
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
          <Breadcrumbs items={[{ label: "Hem", to: "/" }, { label: "Personalliggare bygg" }]} />
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground mb-4">

            <ShieldCheck className="h-3.5 w-3.5" />
            Uppfyller Skatteverkets krav i byggbranschen
          </div>
          <h1 className="text-3xl md:text-5xl font-semibold tracking-tight leading-tight">
            Personalliggare bygg – elektronisk personalliggare för byggarbetsplatser
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Byggliggaren är en personalliggare för bygg som uppfyller Skatteverkets krav på elektronisk
            personalliggare i byggbranschen. Gjord för mindre byggprojekt — till fast pris och direkt i webbläsaren.
          </p>
          <p className="mt-3 text-base text-muted-foreground">
            Faktagranskad 14 juni 2026 mot {" "}
            <SkatteverketLink />.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link to="/login" className="activate-pulse-self inline-flex items-center gap-2 cta-start bg-primary text-primary-foreground px-5 py-3 rounded-full font-semibold hover:bg-primary/90">
              Starta ett byggprojekt
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/krav" className="text-sm font-medium text-primary hover:underline">
              Skatteverkets krav →
            </Link>
          </div>
          <div className="mt-4">
          </div>

          <h2 className="text-2xl font-semibold mt-12">Krav på personalliggare i byggbranschen</h2>
          <p className="mt-3 text-muted-foreground">
            Sedan 2016 ska personalliggare på byggarbetsplatser vara elektronisk. Reglerna gäller för alla
            byggprojekt där den totala byggkostnaden överstiger fyra prisbasbelopp, om inget undantag gäller.
            Läs den fullständiga genomgången av <Link to="/krav" className="text-primary underline underline-offset-2 hover:opacity-80">kraven på personalliggare</Link>.
          </p>
          <ul className="mt-3 space-y-2">
            <Row text="Elektronisk liggare — pappersliggare är inte tillåten i byggbranschen" />
            <Row text="Alla på byggarbetsplatsen ska registreras: namn, personnummer, arbetsgivare" />
            <Row text="In- och utcheckning sker i realtid" />
            <Row text="Liggaren ska kunna visas direkt vid Skatteverkets kontroll" />
            <Row text="Kontrollavgift på 12 500 kr per kontroll om liggaren saknas" />
          </ul>

          <SkatteverketSource />

          <h2 className="text-2xl font-semibold mt-10">Koll på underentreprenörerna</h2>
          <p className="mt-3 text-muted-foreground">
            När du lägger in ett företag med svenskt organisationsnummer kontrollerar Byggliggaren automatiskt
            mot SCB:s företagsregister om underentreprenören är registrerad för F-skatt och om bolaget är försatt
            i konkurs, likvidation eller avregistrerat. Kontrollen görs om minst en gång i veckan medan projektet
            används och anmärkningar visas direkt i projektadmin. Ansvaret för vilka företag som anlitas ligger
            kvar hos dig, så stäm även av F-skatten hos Skatteverket innan du betalar en faktura.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Återsamlingslista vid larm och övning</h2>
          <p className="mt-3 text-muted-foreground">
            Eftersom alla checkar in och ut vet Byggliggaren vilka som är på arbetsplatsen just nu. Vid brandlarm
            eller utrymningsövning öppnar du återsamlingslistan i mobilen, prickar av personerna på
            återsamlingsplatsen och ser direkt vilka som saknas och deras telefonnummer. BAS-U, BAS-P och
            skyddsombud kan märkas ut i personallistan och visas först i telefonboken.
          </p>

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
            även för utländska arbetare med stöd för 22 språk i incheckningsflödet.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Export och kontroll – XML, Excel och PDF</h2>
          <p className="mt-3 text-muted-foreground">
            All data lagras strukturerat och kan exporteras direkt till Skatteverket. Du kan exportera
            personalliggaren som XML enligt Skatteverkets format, som Excel/CSV för bokföring, eller som
            PDF för utskrift vid kontrollbesök. Personalliggaren lagras säkert i molnet och sparas i flera
            år efter projektets slut — utan att du behöver tänka på backuper.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Pris – personalliggare bygg till fast pris utan bindningstid</h2>
          <p className="mt-3 text-muted-foreground">
            <span className="font-semibold text-foreground">299 kr per månad och aktivt projekt.</span> Inga
            startavgifter, ingen bindningstid och inget årsabonnemang. Obegränsat antal personer och företag
            per projekt. Letar du efter en gratis personalliggare-app eller en personalliggare utan
            abonnemang och kort som ID06? Byggliggaren är ett enkelt sätt att komma igång med en
            <Link to="/elektronisk-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">elektronisk personalliggare</Link> snabbt — du
            betalar bara för byggprojekt som faktiskt pågår.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Personalliggare bygg – vad ingår i Byggliggaren?</h2>
          <p className="mt-3 text-muted-foreground">
            Här är en översikt av vad som ingår när du använder Byggliggaren som personalliggare
            på byggarbetsplatsen. Priset är detsamma oavsett hur många som checkar in.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm border border-border rounded-lg">
              <thead className="bg-surface">
                <tr className="text-left">
                  <th className="p-3 font-semibold">Område</th>
                  <th className="p-3 font-semibold">Byggliggaren</th>
                </tr>
              </thead>
              <tbody className="text-muted-foreground">
                <tr className="border-t border-border">
                  <td className="p-3 text-foreground">Pris</td>
                  <td className="p-3">299 kr/mån per aktivt projekt (exkl. moms)</td>
                </tr>
                <tr className="border-t border-border">
                  <td className="p-3 text-foreground">Bindningstid</td>
                  <td className="p-3">Ingen — säg upp när du vill</td>
                </tr>
                <tr className="border-t border-border">
                  <td className="p-3 text-foreground">Hårdvara</td>
                  <td className="p-3">Ingen — en utskriven QR-kod räcker</td>
                </tr>
                <tr className="border-t border-border">
                  <td className="p-3 text-foreground">Installation</td>
                  <td className="p-3">Ingen — fungerar i mobilens webbläsare</td>
                </tr>
                <tr className="border-t border-border">
                  <td className="p-3 text-foreground">Personer och företag</td>
                  <td className="p-3">Obegränsat antal ingår</td>
                </tr>
                <tr className="border-t border-border">
                  <td className="p-3 text-foreground">Export till Skatteverket</td>
                  <td className="p-3">XML, CSV och PDF ingår</td>
                </tr>
                <tr className="border-t border-border">
                  <td className="p-3 text-foreground">Kom igång</td>
                  <td className="p-3">Några minuter</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-base text-muted-foreground">
            Byggliggaren passar småföretag, enmansföretag, underentreprenörer och byggherrar som
            vill möta Skatteverkets krav med mobil och QR-kod, utan kortläsare eller installation.
            Har ditt projekt särskilda krav på passerkontroll eller behörigheter hanteras de separat.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Personalliggare bygg för privatpersoner</h2>
          <p className="mt-3 text-muted-foreground">
            Bygger du om en privatbostad och är byggherre som fysisk person behövs normalt ingen
            personalliggare. Den kan däremot krävas om fastigheten eller byggnationen hör till
            näringsverksamhet, om det är en näringsfastighet eller om ett dödsbo är byggherre.
            När reglerna gäller är beloppsgränsen fyra prisbasbelopp, alltså 236 800 kr år 2026.
            Läs vår {" "}
            <Link
              to="/blogg/$slug"
              params={{ slug: "personalliggare-bygg-privatpersoner-vad-galler-2026" }}
              className="text-primary underline underline-offset-2 hover:opacity-80"
            >
              guide om personalliggare vid privat bygge
            </Link>{" "}
            för att kontrollera gränsfallen.
          </p>

          <SkatteverketSource topic="developer" />

          <h2 className="text-2xl font-semibold mt-12">Personalliggare för din bransch</h2>
          <p className="mt-3 text-muted-foreground">
            Reglerna är samma för alla, men vardagen skiljer sig. Läs den sida som ligger närmast ditt arbete:{" "}
            <Link to="/personalliggare-elektriker" className="text-primary underline underline-offset-2 hover:opacity-80">Elektriker</Link>{" · "}
            <Link to="/personalliggare-vvs" className="text-primary underline underline-offset-2 hover:opacity-80">VVS</Link>{" · "}
            <Link to="/personalliggare-snickare" className="text-primary underline underline-offset-2 hover:opacity-80">Snickare</Link>{" · "}
            <Link to="/personalliggare-malare" className="text-primary underline underline-offset-2 hover:opacity-80">Målare</Link>{" · "}
            <Link to="/personalliggare-plattsattare" className="text-primary underline underline-offset-2 hover:opacity-80">Plattsättare</Link>{" · "}
            <Link to="/personalliggare-taklaggare" className="text-primary underline underline-offset-2 hover:opacity-80">Takläggare</Link>{" · "}
            <Link to="/personalliggare-fasad" className="text-primary underline underline-offset-2 hover:opacity-80">Fasad</Link>{" · "}
            <Link to="/personalliggare-rivning" className="text-primary underline underline-offset-2 hover:opacity-80">Rivning</Link>{" · "}
            <Link to="/personalliggare-markarbeten" className="text-primary underline underline-offset-2 hover:opacity-80">Markarbeten</Link>{" · "}
            <Link to="/personalliggare-anlaggning" className="text-primary underline underline-offset-2 hover:opacity-80">Anläggning</Link>{" · "}
            <Link to="/personalliggare-brf" className="text-primary underline underline-offset-2 hover:opacity-80">Bostadsrättsförening</Link>{" · "}
            <Link to="/personalliggare-rot" className="text-primary underline underline-offset-2 hover:opacity-80">ROT/underentreprenörer</Link>
          </p>
          <div className="mt-4 grid sm:grid-cols-2 gap-4">
            <PillarCard to="/personalliggare-elektriker" title="Elektriker" text="Underentreprenör på flera byggen samtidigt – incheckning utan ID06-kort." />
            <PillarCard to="/personalliggare-vvs" title="VVS-företag" text="Stambyten och badrum kring gränsen på fyra prisbasbelopp." />
            <PillarCard to="/personalliggare-snickare" title="Snickare" text="Snickerier som UE eller huvudentreprenör – QR-incheckning utan kort." />
            <PillarCard to="/personalliggare-malare" title="Målare" text="Fasad, trapphus och invändig målning på flera adresser." />
            <PillarCard to="/personalliggare-plattsattare" title="Plattsättare" text="Badrum efter badrum vid stambyten och nyproduktion." />
            <PillarCard to="/personalliggare-taklaggare" title="Takläggare" text="Takbyten utan bod – QR-koden sitter på ställningen." />
            <PillarCard to="/personalliggare-fasad" title="Fasad och ställning" text="Flera UE på samma ställning – en QR-kod för alla." />
            <PillarCard to="/personalliggare-rivning" title="Rivning" text="Liggaren på plats från första rivningsdagen." />
            <PillarCard to="/personalliggare-markarbeten" title="Markarbeten" text="Schakt, grund och VA – fungerar även utan täckning." />
            <PillarCard to="/personalliggare-anlaggning" title="Anläggning" text="Väg, mark och ledningsarbete på utspridda arbetsplatser." />
            <PillarCard to="/personalliggare-brf" title="Bostadsrättsförening" text="Stambyte och fasadrenovering – styrelsen är byggherre och ansvarig." />
            <PillarCard to="/personalliggare-rot" title="ROT och underentreprenörer" text="ROT-jobb och UE-kedjor utan kort och kortläsare." />
          </div>

          <h2 className="text-2xl font-semibold mt-10">Elektronisk eller digital personalliggare?</h2>
          <p className="mt-3 text-muted-foreground">
            <Link to="/elektronisk-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">Elektronisk personalliggare</Link>{" "}
            är lagtermen och de tekniska kraven.{" "}
            <Link to="/digital-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">Digital personalliggare</Link>{" "}
            handlar om produkten: app, QR-incheckning och funktioner i praktiken. Se även{" "}
            <Link to="/funktion" className="text-primary underline underline-offset-2 hover:opacity-80">så fungerar det</Link>.
          </p>

          <h2 className="text-2xl font-semibold mt-10">Regler och krav</h2>
          <p className="mt-3 text-muted-foreground">
            Hela regelverket, kontrollavgifter och ansvar finns på{" "}
            <Link to="/krav" className="text-primary underline underline-offset-2 hover:opacity-80">Skatteverkets krav</Link>. Är du
            osäker på om just ditt projekt omfattas, gör{" "}
            <Link to="/behover-jag-personalliggare" className="text-primary underline underline-offset-2 hover:opacity-80">testet: behöver jag personalliggare?</Link>{" "}
            Läs om{" "}
            <Link to="/funktion" className="text-primary underline underline-offset-2 hover:opacity-80">funktionerna</Link> och{" "}
            <Link to="/pris" className="text-primary underline underline-offset-2 hover:opacity-80">priset</Link>.
          </p>




          <div className="mt-12 p-6 rounded-lg border border-border bg-card">
            <h2 className="text-xl font-semibold">Kom igång med personalliggare bygg</h2>
            <p className="mt-2 text-muted-foreground">
              Skapa ditt första byggprojekt på under fem minuter och uppfyll Skatteverkets krav direkt.
            </p>
            <Link to="/login" className="activate-pulse-self mt-4 inline-flex items-center gap-2 cta-start bg-primary text-primary-foreground px-5 py-3 rounded-full font-semibold hover:bg-primary/90">
              Starta ett byggprojekt
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <aside className="mt-14">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" />
              Relaterade artiklar
            </h2>
            <p className="mt-1 text-base text-muted-foreground">
              Läs mer om personalliggare för bygg och hur du väljer rätt lösning.
            </p>
            <div className="mt-4 grid sm:grid-cols-3 gap-4">
              <ArticleCard
                href="/blogg/qr-kod-personalliggare-bygg-smidig-incheckning"
                title="QR-kod personalliggare bygg"
                excerpt="Så fungerar smidig incheckning på byggarbetsplatsen utan app eller ID06-kort."
              />
              <ArticleCard
                href="/blogg/personalliggare-app-bygg-utan-id06-2026"
                title="Behöver man ID06 för personalliggare?"
                excerpt="Så väljer du rätt digitalt system för små byggföretag – från 299 kr/mån."
              />
              <ArticleCard
                href="/blogg/skatteverket-kontroll-personalliggare-bygg-2026"
                title="Skatteverkets kontroll"
                excerpt="Så klarar du oanmälda kontrollbesök 2026 – checklista och kontrollavgifter."
              />
            </div>
          </aside>
        </article>
      </main>
      <MarketingFooter />
    </div>
  );
}

function Row({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-2 text-base">
      <MarketingCheck />
      <span>{text}</span>
    </li>
  );
}

function ArticleCard({ href, title, excerpt }: { href: string; title: string; excerpt: string }) {
  return (
    <Link to={href} className="group block border border-border rounded-lg bg-card p-4 hover:border-primary/50 transition-colors">
      <h3 className="font-semibold text-sm group-hover:text-primary transition-colors">{title}</h3>
      <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{excerpt}</p>
    </Link>
  );
}

function PillarCard({ to, title, text }: { to: string; title: string; text: string }) {
  return (
    <Link to={to} className="group block border border-border rounded-lg bg-card p-4 hover:border-primary/50 transition-colors">
      <h3 className="font-semibold text-base group-hover:text-primary transition-colors">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{text}</p>
    </Link>
  );
}
