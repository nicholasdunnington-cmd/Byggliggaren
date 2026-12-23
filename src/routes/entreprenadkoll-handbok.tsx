import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { EkMarketingHeader } from "@/components/hantverkaravtalet/HantverkaravtaletLanding";
import { getIsEntreprenadkollLegalSite } from "@/lib/entreprenadkoll-site";
import manual from "@/lib/ek-manual.json";
import pdf from "@/assets/entreprenadkoll-handbok.pdf.asset.json";

const title = "Användarhandbok | Entreprenadkoll";
const description = "Så använder du Entreprenadkoll: skapa jobb, skicka offerter, få kundens klartecken, samla ROT-uppgifter och ta ut fakturaunderlag.";
export const Route = createFileRoute("/entreprenadkoll-handbok")({
  beforeLoad: () => { if (!getIsEntreprenadkollLegalSite("entreprenadkoll")) throw notFound(); },
  head: () => ({
    meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary" }],
    links: [{ rel: "canonical", href: "https://entreprenadkoll.se/entreprenadkoll-handbok" }, { rel: "icon", type: "image/svg+xml", href: "/entreprenadkoll-favicon.svg" }],
  }),
  component: Handbook,
});
function Handbook() {
  return <div className="ha-theme min-h-screen bg-background text-foreground">
    <EkMarketingHeader />
    <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <Link to="/" className="text-sm underline underline-offset-4">Till startsidan</Link>
      <h1 className="mt-5 text-3xl font-semibold tracking-tight">Användarhandbok</h1>
      <p className="mt-3 text-muted-foreground">Från första kundkontakten till fakturaunderlaget. Här hittar du stegen i Entreprenadkoll.</p>
      <p className="mt-2 text-sm text-muted-foreground">Uppdaterad {manual.updated}</p>
      <a href={pdf.url} download="entreprenadkoll-handbok.pdf" className="ha-primary mt-5">Ladda ner handboken (PDF)</a>
      <nav aria-label="Handbokens innehåll" className="my-8 border-y border-border py-5">
        <h2 className="font-semibold">Innehåll</h2>
        <ol className="mt-3 space-y-2">{manual.sections.map(section => <li key={section.id}><a href={`#${section.id}`} className="underline underline-offset-4">{section.title}</a></li>)}</ol>
      </nav>
      {manual.sections.map(section => <section key={section.id} id={section.id} className="mb-8 scroll-mt-24">
        <h2 className="text-xl font-semibold">{section.title}</h2>
        {section.paragraphs.map(text => <p key={text} className="mt-3 leading-relaxed text-muted-foreground">{text}</p>)}
      </section>)}
      <a href="mailto:info@entreprenadkoll.se" className="underline underline-offset-4">info@entreprenadkoll.se</a>
    </main>
    <footer className="mx-auto max-w-3xl border-t border-border px-4 py-6 text-sm text-muted-foreground">Entreprenadkoll · Valverick AB</footer>
  </div>;
}
