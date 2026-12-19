import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, FileText, Mic, Menu, X, BookOpen, LogIn, Play } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";
import { MarketingCheck } from "@/components/MarketingCheck";
import { StoreBadges } from "@/components/StoreBadges";
import logo from "@/assets/entreprenadkoll-logo.png.asset.json";
import appIcon from "@/assets/entreprenadkoll-appikon.png.asset.json";
import heroImage from "@/assets/entreprenadkoll-hantverkare.jpg.asset.json";

const features = [
  { title: "Kom överens innan du börjar", text: "Skriv ett enkelt avtal med omfattning och pris. Fast pris eller löpande timmar och material – du väljer.", detail: "Grundavtalet följer med hela jobbet." },
  { title: "Få klartecken på tilläggen", text: "Mer jobb än ni tänkt? Skicka ett tillägg via SMS. Kunden läser och godkänner via en personlig länk, utan konto eller app.", detail: "Överenskommelsen sparas, inte bara samtalet." },
  { title: "Få med det du ska fakturera", text: "Samla timmar, material, kvittofoton och ROT-uppgifter. Ta underlaget vidare till bokföraren eller ditt bokföringsprogram.", detail: "Faktureringen sker i ditt vanliga program." },
];
const storeLinks = { appStore: null, googlePlay: null };
type ComingPage = "Inloggning" | "Blogg" | "Användarvillkor" | "Integritet";

function Wordmark() {
  return <img src={logo.url} alt="Entreprenadkoll.se" width={690} height={87} className="ha-wordmark" />;
}

const sectionLinks = [
  { href: "#sa-funkar-det", label: "Funktion" },
  { href: "#pris", label: "Pris" },
  { href: "#handbok", label: "Handbok" },
  { href: "#appen", label: "Installera app" },
];

function DraftHeader({ onComing }: { onComing: (page: ComingPage) => void }) {
  const hidden = useHideOnScroll();
  const [menuOpen, setMenuOpen] = useState(false);
  return <header className={`ha-header sticky top-0 z-30 transition-[translate] duration-200 motion-reduce:transition-none ${hidden && !menuOpen ? "-translate-y-full" : ""}`}>
    <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-4 py-3">
      <a href="#top" aria-label="Entreprenadkoll – startsida" className="flex min-w-0 flex-1 items-center"><Wordmark /></a>
      <nav aria-label="Huvudmeny" className="flex shrink-0 items-center gap-2 text-sm md:gap-4 md:text-base">
        <button onClick={() => onComing("Inloggning")} className="inline-flex min-h-11 items-center gap-1.5 font-semibold">Logga in <LogIn className="hidden h-4 w-4 sm:block" /></button>
        <DropdownMenu modal={false} open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Meny" className="ha-menu-trigger h-10 w-10">{menuOpen ? <X /> : <Menu />}</Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={12} collisionPadding={16} className="ha-theme ha-nav-menu w-72 max-w-[calc(100vw-32px)] rounded-lg p-2">
            {sectionLinks.map(item => <DropdownMenuItem key={item.href} asChild><a href={item.href} className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-4 text-base">{item.label}<ArrowUpRight className="ml-auto h-4 w-4 text-muted-foreground" /></a></DropdownMenuItem>)}
            <DropdownMenuItem onSelect={() => onComing("Blogg")} className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-4 text-base">Blogg <span className="ml-auto text-xs text-muted-foreground">Kommer</span></DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </nav>
    </div>
  </header>;
}

function DraftMobileBar({ openDemo }: { openDemo: () => void }) {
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
      <p className="font-semibold">30 dagar gratis vid lansering</p>
      <p className="text-muted-foreground">329 kr/mån per person · exkl. moms</p>
    </div>
    <button className="ha-primary w-full" onClick={openDemo}>Testa ett exempel <ArrowRight size={18} /></button>
  </aside>;
}

function DraftFooter({ onComing }: { onComing: (page: ComingPage) => void }) {
  return <footer className="ha-footer mx-auto mt-10 max-w-5xl space-y-3 border-t border-border px-4 pt-6 text-sm text-muted-foreground">
    <p className="italic text-foreground">Entreprenadkoll – ditt jobb, kundens klartecken.</p>
    <p>Valverick AB · 559573-1869 · Stockholm, Sverige</p>
    <nav aria-label="Sidfot" className="flex flex-wrap items-center gap-x-5 gap-y-3 text-foreground">
      <a href="#sa-funkar-det" className="underline underline-offset-4">Funktion</a>
      <a href="#handbok" className="inline-flex items-center gap-1.5 underline underline-offset-4"><BookOpen size={14} /> Handbok</a>
      <button onClick={() => onComing("Integritet")} className="underline underline-offset-4">Integritet</button>
      <button onClick={() => onComing("Användarvillkor")} className="underline underline-offset-4">Användarvillkor</button>
    </nav>
    <p className="text-xs">Förhandsvisning. App, inloggning och tjänstekopplingar är ännu inte lanserade.</p>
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
  const [comingPage, setComingPage] = useState<ComingPage | null>(null);
  const openDemo = () => { setDemoKey(key => key + 1); setDemoOpen(true); };
  return <div className="ha-theme ha-landing min-h-screen bg-background text-foreground">
    <DraftHeader onComing={setComingPage} />
    <main id="top">
      <section className="ha-cover bg-landing-hero text-landing-hero-foreground" aria-labelledby="ek-title">
        <div className="mx-auto grid max-w-5xl items-center gap-8 px-4 py-7 sm:py-12 lg:grid-cols-[1.15fr_1fr] lg:gap-12 lg:py-16">
          <div className="min-w-0">
            <p className="ha-eyebrow mb-4 text-primary">FÖR DEN LILLA HANTVERKSFIRMAN · FÖRHANDSVISNING</p>
            <h1 id="ek-title" className="text-3xl font-semibold leading-tight tracking-tight sm:text-5xl">Ditt jobb.<br />Kundens klartecken.<br />Svart på vitt.</h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-landing-hero-muted sm:text-lg">Avtal, ÄTA och fakturaunderlag i mobilen. Kom överens om jobbet, få tilläggen godkända och samla det du ska ta betalt för.</p>
            <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-7">
              <button data-ek-start-cta className="ha-primary" onClick={openDemo}>Testa ett exempel <ArrowRight size={18} /></button>
              <a href="#film" className="ha-cover-link">Så fungerar det <ArrowRight size={16} /></a>
            </div>
            <div id="appen" className="mt-4">
              <StoreBadges links={storeLinks} />
              <p className="mt-2 text-xs text-landing-hero-muted">App för iPhone och Android kommer vid lansering.</p>
            </div>
          </div>
          <div id="film" className="min-w-0" aria-labelledby="ek-film-title">
            <div className="ha-film relative isolate aspect-video overflow-hidden rounded-xl border border-landing-hero-foreground/20">
              <img src={heroImage.url} alt="Hantverkare ser över jobbet i mobilen" width={1792} height={1008} fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover" />
              <div className="ha-film-shade absolute inset-0 -z-10" />
              <div className="flex h-full flex-col items-center justify-center gap-3 p-5 text-center">
                <span className="ha-film-play flex size-14 items-center justify-center rounded-full" aria-hidden="true"><Play size={22} /></span>
                <h2 id="ek-film-title" className="text-lg font-semibold">Så fungerar Entreprenadkoll</h2>
                <p className="text-sm text-landing-hero-muted">Presentationsfilm kommer</p>
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-landing-hero-muted">Avtal → kundens klartecken → fakturaunderlag</p>
          </div>
        </div>
      </section>
      <section id="sa-funkar-det" className="mx-auto max-w-5xl px-4 py-9 sm:py-12" aria-labelledby="ek-parts">
        <h2 id="ek-parts" className="text-2xl font-semibold tracking-tight">Mindre att reda ut. Mer tid för jobbet.</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">{features.map((part, index) => <article key={part.title} className="flex flex-col rounded-xl border border-border bg-card p-5">
          <span className="ha-step mb-4 flex size-8 items-center justify-center rounded-full text-sm font-semibold">{index + 1}</span>
          <h3 className="text-lg font-semibold">{part.title}</h3>
          <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{part.text}</p>
          <p className="mt-5 flex gap-2.5 border-t border-border pt-4 text-sm"><MarketingCheck className="bg-primary text-primary-foreground" /><span>{part.detail}</span></p>
        </article>)}</div>
      </section>
      <section id="pris" className="border-y border-border bg-surface" aria-labelledby="ek-price">
        <div className="mx-auto grid max-w-5xl items-center gap-7 px-4 py-9 sm:py-12 md:grid-cols-2">
          <div>
            <h2 id="ek-price" className="text-2xl font-semibold tracking-tight">Ett verktyg. Ett pris per person.</h2>
            <p className="mt-3 flex flex-wrap items-baseline gap-x-2"><span className="text-4xl font-semibold">329 kr</span><span className="text-muted-foreground">/mån, exkl. moms</span></p>
            <p className="mt-3 text-sm text-muted-foreground">30 dagar gratis vid lansering. Ingen bindningstid.<br />Personlig licens. Abonnemanget hanteras på webben.</p>
          </div>
          <div className="flex items-center gap-5 rounded-xl border border-border bg-card p-5">
            <img src={appIcon.url} alt="Entreprenadkolls appikon: svart EK på gul bakgrund" width={1024} height={1024} loading="lazy" className="size-20 shrink-0 rounded-2xl" />
            <div className="min-w-0"><h3 className="text-lg font-semibold">Jobbet i fickan.</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">För dig som gör jobbet själv eller driver en liten firma.</p><button onClick={openDemo} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">Se hela flödet <ArrowRight size={16} /></button></div>
          </div>
        </div>
      </section>
      <section id="handbok" className="mx-auto max-w-5xl px-4 py-9 sm:py-10" aria-labelledby="ek-manual">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div className="flex items-center gap-3"><BookOpen size={22} className="shrink-0" /><div><h2 id="ek-manual" className="text-base font-semibold">En kort handbok. Hela flödet.</h2><p className="mt-1 text-sm text-muted-foreground">PDF-handboken kommer vid lansering.</p></div></div>
          <a href="#fragor" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">Vanliga frågor <ArrowRight size={16} /></a>
        </div>
        <div id="fragor" className="mt-5 space-y-2" aria-label="Vanliga frågor">
          {[
            ["Behöver kunden en app eller ett konto?", "Nej. Kunden får en personlig SMS-länk för att läsa och godkänna. Avtalsversion och tidpunkt sparas tillsammans. Kunden lämnar ROT-uppgifter på en separat sida, aldrig i ett vanligt SMS."],
            ["Fungerar det med både fast pris och löpande räkning?", "Ja, båda prisformerna är planerade. Vid löpande räkning summerar du timmar och material och lägger till foton på inköpsunderlag. Ingen stämpelklocka eller avancerad tidrapportering."],
            ["Skickar Entreprenadkoll fakturan?", "Nej. Du tar fram underlaget här och fakturerar i ditt bokföringsprogram. PDF och kopplingar till exempelvis Fortnox och Bokio är planerade, men ännu inte anslutna. ROT förutsätter att villkoren är uppfyllda."],
          ].map(([q, a]) => <details key={q} className="rounded-lg border border-border bg-card px-4 py-3"><summary className="cursor-pointer text-sm font-semibold">{q}</summary><p className="mt-3 text-sm leading-relaxed text-muted-foreground">{a}</p></details>)}
        </div>
      </section>
    </main>
    <DraftFooter onComing={setComingPage} />
    <DraftMobileBar openDemo={openDemo} />
    <Demo key={demoKey} open={demoOpen} onOpenChange={setDemoOpen} />
    <Dialog open={comingPage !== null} onOpenChange={open => { if (!open) setComingPage(null); }}>
      <DialogContent className="ha-theme max-w-md">
        <DialogTitle>{comingPage} kommer vid lansering</DialogTitle>
        <DialogDescription>Detta är en förhandsvisning av Entreprenadkoll. {comingPage === "Inloggning" ? "Inloggning och abonnemang är inte öppna ännu. Du kan prova exemplet utan konto." : "Den här delen är under förberedelse och är ännu inte publicerad."}</DialogDescription>
        <button onClick={() => setComingPage(null)} className="ha-primary mt-2">Tillbaka till utkastet</button>
      </DialogContent>
    </Dialog>
  </div>;
}
