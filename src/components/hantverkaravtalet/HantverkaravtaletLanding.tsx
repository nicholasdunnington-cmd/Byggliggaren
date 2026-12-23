import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, FileText, Mic, Menu, X, LogIn } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";
import { StoreBadges } from "@/components/StoreBadges";
import { Link } from "@tanstack/react-router";
import { EkLogo } from "@/components/entreprenadkoll/EkShell";
import { EK_CONTACT_EMAIL } from "@/lib/entreprenadkoll-pages";
import heroImage from "@/assets/entreprenadkoll-hantverkare.jpg.asset.json";
import { EkIntroFilm } from "@/components/entreprenadkoll/EkIntroFilm";
import introFilm from "@/assets/entreprenadkoll-introduktion-60s-v3.mp4.asset.json";
import introPoster from "@/assets/entreprenadkoll-film-poster-v1.jpg.asset.json";
import introCaptions from "@/assets/entreprenadkoll-svenska.vtt.asset.json";

const features = [
  { title: "Skicka en tydlig offert", text: "Beskriv jobbet, sätt priset och skicka från ditt eget SMS eller mejl. Kunden godkänner via en länk – utan konto." },
  { title: "Få klartecken på extra jobb", text: "Lägg till pris och foto på ändringar och tillägg (ÄTA). Kundens godkännande sparas tillsammans med jobbet." },
  { title: "Samla timmar, material och bilder", text: "Lägg in arbetade timmar, kostnader, kvitton och foton på utfört arbete. Allt på samma jobb." },
  { title: "Få in kundens ROT-uppgifter", text: "Välj om jobbet ska ha ROT. Kunden lämnar personnummer och bostadsuppgifter via sin personliga länk." },
  { title: "Håll koll på vad du ska ta betalt för", text: "Ta ut fakturaunderlag och markera fakturerat och betalt. Själva fakturan skickar du från ditt bokföringsprogram." },
];
const storeLinks = {
  appStore: "https://apps.apple.com/se/app/id6849663364",
  googlePlay: "https://play.google.com/store/apps/details?id=se.entreprenadkoll.app",
};
const sectionLinks = [
  { href: "#sa-funkar-det", label: "Så hjälper det dig" },
  { href: "#pris", label: "Pris" },
];

export function EkMarketingHeader() {
  const hidden = useHideOnScroll();
  const [menuOpen, setMenuOpen] = useState(false);
  return <header className={`ha-header sticky top-0 z-30 transition-[translate] duration-200 motion-reduce:transition-none ${hidden && !menuOpen ? "-translate-y-full" : ""}`}>
    <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-4 py-3">
      <Link to="/" aria-label="Entreprenadkoll – startsida" className="flex min-w-0 flex-1 items-center"><EkLogo /></Link>
      <nav aria-label="Huvudmeny" className="flex shrink-0 items-center gap-2 text-sm md:gap-4 md:text-base">
        <Link to="/logga-in" className="inline-flex min-h-11 items-center gap-1.5 font-semibold">Logga in <LogIn className="hidden h-4 w-4 sm:block" /></Link>
        <DropdownMenu modal={false} open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Meny" className="ha-menu-trigger h-10 w-10">{menuOpen ? <X /> : <Menu />}</Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={12} collisionPadding={16} className="ha-theme ha-nav-menu w-72 max-w-[calc(100vw-32px)] rounded-lg p-2">
            {sectionLinks.map(item => <DropdownMenuItem key={item.href} asChild><Link to="/" hash={item.href.slice(1)} className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-4 text-base">{item.label}<ArrowUpRight className="ml-auto h-4 w-4 text-muted-foreground" /></Link></DropdownMenuItem>)}
            <DropdownMenuItem asChild><Link to="/entreprenadkoll-handbok" className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-4 text-base">Användarhandbok <ArrowUpRight className="ml-auto h-4 w-4 text-muted-foreground" /></Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link to="/blogg" search={{ site: "entreprenadkoll" }} className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-4 text-base">Blogg <ArrowUpRight className="ml-auto h-4 w-4 text-muted-foreground" /></Link></DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </nav>
    </div>
  </header>;
}

function DraftMobileBar() {
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const start = document.querySelector<HTMLElement>("[data-ek-start-cta]");
      setRevealed(!!start && start.getBoundingClientRect().bottom < 56);
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return <aside aria-label="Prova Entreprenadkoll" data-revealed={revealed} className={`ha-mobile-bar fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background px-4 pt-2.5 transition-[translate,visibility] duration-300 motion-reduce:transition-none md:hidden ${revealed ? "visible translate-y-0" : "invisible translate-y-full"}`}>
    <div className="mb-2 space-y-0.5 text-xs">
      <p className="font-semibold">Prova gratis i 30 dagar</p>
      <p className="text-muted-foreground">329 kr/mån per person · exkl. moms</p>
    </div>
    <Link to="/logga-in" className="ha-primary w-full">Prova gratis <ArrowRight size={18} /></Link>
  </aside>;
}

function DraftFooter() {
  return <footer className="ha-footer mx-auto mt-5 max-w-5xl space-y-3 border-t border-border px-4 pt-5 text-sm text-muted-foreground">
    <p>Valverick AB · 559573-1869 · Stockholm, Sverige</p>
    <nav aria-label="Sidfot" className="flex flex-wrap items-center gap-x-5 gap-y-3 text-foreground">
      <Link to="/entreprenadkoll-handbok" className="underline underline-offset-4">Användarhandbok</Link>
      <Link to="/blogg" search={{ site: "entreprenadkoll" }} className="underline underline-offset-4">Blogg</Link>
      <Link to="/gdpr" search={{ site: "entreprenadkoll" }} className="underline underline-offset-4">Integritetspolicy</Link>
      <Link to="/terms" search={{ site: "entreprenadkoll" }} className="underline underline-offset-4">Användarvillkor</Link>
      <a href={`mailto:${EK_CONTACT_EMAIL}`} className="underline underline-offset-4">{EK_CONTACT_EMAIL}</a>
    </nav>
  </footer>;
}

function Demo({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [step, setStep] = useState(0);
  const [priceModel, setPriceModel] = useState("fast");
  const [job, setJob] = useState("Badrumsrenovering i Nacka");
  const titles = ["Skriv avtalet", "Kunden får ett SMS", "Komplettera för ROT", "Underlag till bokföringen"];
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="ha-theme ha-demo max-h-[90dvh] overflow-y-auto" aria-describedby="ha-demo-description">
    <p className="ha-eyebrow">KLICKBART EXEMPEL · {step + 1} / 4</p>
    <DialogTitle className="text-2xl font-semibold tracking-tight">{titles[step]}</DialogTitle>
    <DialogDescription id="ha-demo-description">Förhandsvisning med exempeluppgifter. Inget sparas och inga SMS skickas.</DialogDescription>
    <div className="flex gap-2" aria-hidden="true">{titles.map((title, i) => <span key={title} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-border"}`} />)}</div>
    {step === 0 && <div className="space-y-4"><label className="ha-field">Vad ska göras?<input value={job} onChange={e => setJob(e.target.value)} /></label><div className="ha-demo-tip"><Mic size={20} /><p>Här planeras röstinmatning: prata in jobbet och granska texten innan du skickar.</p></div><div className="ha-price-choice" role="group" aria-label="Prisform"><button className={priceModel === "fast" ? "ha-primary" : "ha-secondary"} aria-pressed={priceModel === "fast"} onClick={() => setPriceModel("fast")}>Fast pris</button><button className={priceModel === "lopande" ? "ha-primary" : "ha-secondary"} aria-pressed={priceModel === "lopande"} onClick={() => setPriceModel("lopande")}>Löpande räkning</button></div><div className="ha-demo-spec"><span>Kund</span><strong>Anna Andersson (exempel)</strong>{priceModel === "fast" ? <><span>Arbete inkl. moms</span><strong>45 000 kr</strong><span>Material inkl. moms</span><strong>20 000 kr</strong><span>Totalt före eventuellt ROT</span><strong>65 000 kr</strong></> : <><span>Timpris inkl. moms</span><strong>680 kr / timme</strong><span>Material</span><strong>Enligt inköpsunderlag</strong><span>Prisform</span><strong>Löpande räkning</strong></>}</div><p className="text-sm text-muted-foreground">Omfattning, prisform, tidsplan och villkor följer med avtalet.</p></div>}
    {step === 1 && <div><div className="ha-sms-bubble"><p>Hej Anna! Exempelfirman har skickat ett avtal:</p><p className="my-4 font-semibold">{job || "Ditt jobb"}<br />{priceModel === "fast" ? "65 000 kr inkl. moms, före eventuellt ROT." : "680 kr / timme inkl. moms. Material enligt inköpsunderlag."}</p><p>Läs omfattning, pris och villkor via din personliga länk. Tryck på ”Godkänn avtal” när allt stämmer.</p><span className="mt-4 block text-sm underline">entreprenadkoll.se/a/exempel</span></div><p className="mt-4 text-sm text-muted-foreground">Kunden behöver varken konto eller app. Frågor och ändringsönskemål kräver granskning; ett klartecken sparas med den avtalsversion kunden läste.</p></div>}
    {step === 2 && <div className="space-y-4"><p className="text-sm text-muted-foreground">Kunden kompletterar via en separat sida. Personnummer ska inte skrivas i ett vanligt SMS.</p><div className="ha-demo-spec"><span>Bostadstyp</span><strong>Villa</strong><span>Fastighetsbeteckning</span><strong>Nacka Exemplet 1:24</strong><span>Personnummer</span><strong>Fylls i av kunden</strong><span>Dela ROT på två personer?</span><strong>Valbart</strong></div><p className="ha-demo-tip">För bostadsrätt behövs föreningens organisationsnummer och lägenhetsnummer. ROT förutsätter att villkoren är uppfyllda; det garanteras inte av appen.</p></div>}
    {step === 3 && <div className="space-y-3"><div className="ha-demo-summary"><FileText size={28} /><h3 className="font-semibold">{job || "Ditt jobb"}</h3><p className="text-sm text-muted-foreground">Grundavtal + godkända tillägg + fakturaunderlag</p></div>{["Det avtal kunden fick läsa", "Svar och tidpunkt för godkännandet", "Varje tillägg med eget klartecken", "Totala timmar och materialkostnad", "Foto på kvitto eller inköpsunderlag", "ROT-uppgifter, även för två personer"].map(text => <p key={text} className="flex gap-3 text-sm"><Check size={17} className="shrink-0 text-success" />{text}</p>)}<div className="ha-demo-tip">{priceModel === "lopande" ? "Exempel: 14 arbetade timmar och 3 450 kr i material. Lägg till foto på inköpsunderlaget." : "Fastpriset och godkända tillägg följer med underlaget, tillsammans med eventuella inköpsunderlag."}</div><p className="pt-3 text-sm text-muted-foreground">Planerat: skicka fakturautkast till Fortnox eller Bokio, eller ladda ner underlaget till bokföraren. Fakturan skickas från ditt bokföringsprogram. Ingen export sker i exemplet.</p></div>}
    <div className="mt-2 flex gap-3">{step > 0 && <button className="ha-secondary" onClick={() => setStep(step - 1)}>Tillbaka</button>}<button className="ha-primary flex-1" onClick={() => step < 3 ? setStep(step + 1) : onOpenChange(false)}>{step === 3 ? "Stäng exemplet" : "Nästa steg"}{step < 3 && <ArrowRight size={17} />}</button></div>
  </DialogContent></Dialog>;
}

export function HantverkaravtaletLanding() {
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoKey, setDemoKey] = useState(0);
  const openDemo = () => { setDemoKey(key => key + 1); setDemoOpen(true); };
  return <div className="ha-theme ha-landing min-h-screen bg-background text-foreground">
    <EkMarketingHeader />
    <main id="top">
      <section className="ha-cover bg-landing-hero text-landing-hero-foreground" aria-labelledby="ek-title">
        <div className="mx-auto grid max-w-5xl items-center gap-6 px-4 py-6 sm:py-9 lg:grid-cols-[1.2fr_1fr] lg:gap-10">
          <div className="min-w-0">
            <p className="ha-eyebrow mb-3 text-primary">FÖR DIG SOM DRIVER EN LITEN HANTVERKSFIRMA</p>
            <h1 id="ek-title" className="text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">Från offert till<br />fakturaunderlag.</h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-landing-hero-muted">Jobbet, priset och kundens godkännande på ett ställe. Även när det blir extra arbete.</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link to="/logga-in" data-ek-start-cta className="ha-primary">Prova gratis <ArrowRight size={18} /></Link>
              <button onClick={openDemo} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">Se ett exempel <ArrowRight size={16} /></button>
              <a href="#film" className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">Se filmen (60 s)</a>
            </div>
            <p className="mt-2 text-xs text-landing-hero-muted">30 dagar utan kostnad. Inget kort behövs.</p>
            <div id="appen" className="mt-3"><StoreBadges links={storeLinks} /></div>
          </div>
          <img src={heroImage.url} alt="Hantverkare ser över jobbet i mobilen" width={1792} height={1008} fetchPriority="high" className="hidden aspect-[4/3] w-full rounded-xl object-cover lg:block" />
        </div>
      </section>
      <div className="pt-6"><EkIntroFilm filmUrl={introFilm.url} posterUrl={introPoster.url} captionsUrl={introCaptions.url} /></div>
      <section id="sa-funkar-det" className="mx-auto max-w-5xl px-4 py-6 sm:py-8" aria-labelledby="ek-parts">
        <h2 id="ek-parts" className="text-xl font-semibold tracking-tight sm:text-2xl">Fem saker du får hjälp med.</h2>
        <ol className="mt-3 divide-y divide-border">
          {features.map((part, index) => <li key={part.title} className="grid grid-cols-[24px_minmax(0,1fr)] gap-x-3 py-3 sm:grid-cols-[28px_260px_minmax(0,1fr)] sm:gap-x-4 sm:py-4">
            <span className="pt-0.5 text-sm font-semibold text-muted-foreground" aria-hidden="true">0{index + 1}</span>
            <h3 className="text-base font-semibold leading-snug">{part.title}</h3>
            <p className="col-start-2 mt-1 text-sm leading-relaxed text-muted-foreground sm:col-start-3 sm:mt-0">{part.text}</p>
          </li>)}
        </ol>
      </section>
      <section id="pris" className="border-y border-border bg-surface" aria-labelledby="ek-price">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-5 sm:py-6">
          <div>
            <h2 id="ek-price" className="text-xl font-semibold">329 kr <span className="text-sm font-normal text-muted-foreground">/mån per person, exkl. moms</span></h2>
            <p className="mt-1 text-sm text-muted-foreground">30 dagar gratis. Ingen bindningstid.</p>
          </div>
          <Link to="/logga-in" className="ha-primary">Prova Entreprenadkoll <ArrowRight size={18} /></Link>
        </div>
      </section>
    </main>
    <DraftFooter />
    <DraftMobileBar />
    <Demo key={demoKey} open={demoOpen} onOpenChange={setDemoOpen} />
  </div>;
}
