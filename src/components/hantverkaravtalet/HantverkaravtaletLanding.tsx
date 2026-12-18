import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, FileText, Mic, Menu, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";
import { MarketingCheck } from "@/components/MarketingCheck";
import heroImage from "@/assets/entreprenadkoll-hantverkare.jpg.asset.json";

const features = [
  { title: "Grundavtal och ÄTA", intro: "Kom överens om jobbet – och få med det som tillkommer längs vägen.", points: ["Enklare avtal för jobb upp till cirka två veckor", "Omfattning, tidsplan och villkor på samma ställe", "Fast pris eller löpande timmar och material", "Varje tillägg kopplat till det ursprungliga jobbet"] },
  { title: "Kundens klartecken", intro: "Kunden ser vad som ska göras och vad det kostar innan du börjar.", points: ["Personlig länk direkt i kundens SMS", "Läs och godkänn utan konto eller app", "Avtalsversion och godkännande sparas tillsammans", "Frågor och ändringar granskas innan ett nytt förslag skickas"] },
  { title: "Underlag till bokföringen", intro: "Få med det du ska ta betalt för. Fakturera i ditt vanliga bokföringsprogram.", points: ["Summera totalt antal timmar och materialkostnad", "Fota kvitto eller annat inköpsunderlag", "Samla kundens ROT-uppgifter, även för två personer", "Planerad export till bokföringen eller nedladdning som PDF"] },
];
const trust = [
  { title: "För dig och den lilla firman", text: "En personlig licens för 329 kr per månad, exkl. moms. En person: 329 kr. Två: 658 kr. Tre: 987 kr." },
  { title: "Jobbet i mobilen. Underlaget vidare.", text: "Prata in beskrivningen, granska och skicka. Samla överenskommelsen och underlaget utan artikelregister, stämpelklocka eller reskontra." },
  { title: "30 dagar att prova vid lansering", text: "Planerat erbjudande: första månaden gratis och därefter månadsbetalning utan bindningstid. Abonnemanget hanteras på webben." },
];

function Wordmark() {
  return <span className="ha-wordmark"><svg className="ha-mark" viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M7 7h12v24h22v10H7V7Z" fill="currentColor" /><path d="m23 19 7 7L43 9" stroke="var(--primary)" strokeWidth="7" strokeLinejoin="miter" /><path d="M10 14h5M10 21h5M10 28h5" stroke="var(--ha-ink)" strokeWidth="2" /></svg><span>entreprenadkoll<span className="text-primary">.</span><span className="ha-wordmark-sub">DITT JOBB. KUNDENS KLARTECKEN.</span></span></span>;
}


const sectionLinks = [
  { href: "#sa-funkar-det", label: "Så fungerar det" },
  { href: "#pris", label: "Pris" },
  { href: "#fragor", label: "Vanliga frågor" },
];

function DraftHeader({ openDemo }: { openDemo: () => void }) {
  const hidden = useHideOnScroll();
  const [menuOpen, setMenuOpen] = useState(false);
  return <header className={`ha-header sticky top-0 z-30 mb-6 transition-[translate] duration-200 motion-reduce:transition-none ${hidden && !menuOpen ? "-translate-y-full" : ""}`}>
    <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-3 px-4 py-3">
      <a href="#top" aria-label="Entreprenadkoll – startsida" className="flex min-w-0 flex-1 items-center"><Wordmark /></a>
      <nav aria-label="Huvudmeny" className="flex shrink-0 items-center gap-2 text-sm md:gap-4 md:text-base">
        <button onClick={openDemo} className="inline-flex min-h-11 items-center gap-1.5 font-semibold">Se exempel <ArrowUpRight className="h-4 w-4" /></button>
        <DropdownMenu modal={false} open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Meny" className="ha-menu-trigger h-10 w-10">{menuOpen ? <X /> : <Menu />}</Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={12} collisionPadding={16} className="ha-theme ha-nav-menu w-72 max-w-[calc(100vw-32px)] rounded-lg p-2">
            {sectionLinks.map(item => <DropdownMenuItem key={item.href} asChild><a href={item.href} className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-4 text-base">{item.label}<ArrowUpRight className="ml-auto text-muted-foreground" /></a></DropdownMenuItem>)}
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
      <p className="font-semibold">Planerat: första månaden gratis</p>
      <p className="text-muted-foreground">Sedan 329 kr/mån per person · exkl. moms</p>
    </div>
    <button className="ha-primary w-full" onClick={openDemo}>Testa ett exempel <ArrowRight size={18} /></button>
  </aside>;
}

function DraftFooter() {
  return <footer className="ha-footer mx-auto mt-12 max-w-5xl space-y-2 border-t border-border px-4 pt-6 text-sm text-muted-foreground">
    <p className="italic text-foreground">Entreprenadkoll – avtal, ÄTA och fakturaunderlag i mobilen</p>
    <p className="text-xs">App och webb planeras. Detta är en förhandsvisning, inte en lanserad tjänst.</p>
    <p>Valverick AB · 559573-1869 · Stockholm, Sverige</p>
    <nav aria-label="Sidfot" className="flex flex-wrap gap-x-4 gap-y-2 pt-2 text-foreground">
      {sectionLinks.map(item => <a key={item.href} href={item.href} className="underline">{item.label}</a>)}
    </nav>
    <p className="pt-2">Besök även <a href="https://restaurangboken.se" className="underline text-foreground">Restaurangboken</a> och <a href="https://byggliggaren.com" className="underline text-foreground">Byggliggaren</a>.</p>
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
    <DraftHeader openDemo={openDemo} />
    <main id="top">
      <p className="mx-auto mb-3 max-w-5xl px-4 text-xs text-muted-foreground">Förhandsvisning · En ny tjänst från Valverick · Inte lanserad ännu</p>
      <section className="ha-cover relative isolate overflow-hidden bg-landing-hero text-landing-hero-foreground" aria-labelledby="ek-title">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:py-14 lg:py-20">
          <div className="max-w-2xl lg:max-w-136">
            <h1 id="ek-title" className="text-3xl leading-tight tracking-tight sm:text-5xl [text-wrap:balance]">Avtal, ÄTA och fakturaunderlag för hantverkare</h1>
            <p className="mt-2 text-xl font-medium text-landing-hero-muted sm:text-2xl">Ditt jobb. Kundens klartecken. Svart på vitt.</p>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-landing-hero-muted sm:mt-5 sm:text-lg">Kom överens om jobbet, få klartecken på tilläggen och samla det du ska fakturera. Du arbetar i mobilen. Kunden behöver bara en SMS-länk.</p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:mt-7 sm:gap-3">
              <button data-ek-start-cta className="ha-primary" onClick={openDemo}>Testa ett exempel <ArrowRight size={18} /></button>
              <a href="#sa-funkar-det" className="ha-cover-link">Så fungerar det <ArrowRight size={16} /></a>
            </div>
            <p className="mt-3 text-sm text-landing-hero-muted">329 kr/mån per person, exkl. moms. Planerad gratis provperiod: 30 dagar.</p>
            <p className="mt-1 text-sm text-landing-hero-muted">För den lilla hantverksfirman. Fast pris eller löpande räkning.</p>
          </div>
        </div>
        <img src={heroImage.url} alt="Hantverkare ser över jobbet i mobilen under en renovering" width={1792} height={1008} fetchPriority="high" className="block aspect-video w-full object-cover lg:absolute lg:inset-y-0 lg:right-0 lg:-z-20 lg:aspect-auto lg:h-full lg:w-[54%] lg:object-[65%_50%]" />
        <div className="absolute inset-y-0 right-0 -z-10 hidden w-[54%] bg-linear-to-r from-landing-hero via-landing-hero/45 via-30% to-transparent lg:block" aria-hidden="true" />
      </section>
      <section id="sa-funkar-det" className="mx-auto max-w-5xl scroll-mt-6 px-4 py-10 sm:py-14" aria-labelledby="ek-parts">
        <h2 id="ek-parts" className="text-2xl tracking-tight">Tre delar. Från överenskommelse till underlag.</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">Ett extrajobb ska inte stanna vid ett samtal. Få med vad ni kom överens om medan du är på plats.</p>
        <div className="mt-6 grid gap-5 md:grid-cols-3">{features.map(part => <article key={part.title} className="flex flex-col rounded-xl border border-border bg-card p-5 shadow-sm">
          <h3 className="text-lg">{part.title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{part.intro}</p>
          <ul className="mt-4 flex-1 space-y-3 text-sm">{part.points.map(text => <li key={text} className="flex gap-3"><MarketingCheck className="bg-primary text-primary-foreground" /><span>{text}</span></li>)}</ul>
        </article>)}</div>
        <p className="mt-5 text-sm text-muted-foreground">Planerade funktioner. Det klickbara exemplet visar flödet, men sparar inget och skickar inga SMS.</p>
      </section>
      <section id="pris" className="scroll-mt-6 border-y border-border bg-surface" aria-labelledby="ek-price">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:py-12 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] md:items-start">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 id="ek-price" className="text-lg">Ett verktyg. Ett pris per person.</h2>
            <p className="mt-3 flex flex-wrap items-baseline gap-x-2"><span className="text-4xl font-semibold">329 kr</span><span className="text-muted-foreground">/mån, exkl. moms</span></p>
            <p className="mt-2 text-sm font-semibold text-primary">Planerat: första månaden gratis</p>
            <p className="mt-1 text-sm text-muted-foreground">Personlig licens · App och webb</p>
            <button className="ha-primary mt-5" onClick={openDemo}>Prova flödet nu <ArrowRight size={18} /></button>
            <p className="mt-4 text-sm text-muted-foreground">Köp och registrering öppnar vid lansering.</p>
          </div>
          <ul className="grid gap-6">{trust.map(({title, text}) => <li key={title} className="flex items-start gap-3"><MarketingCheck size="md" className="bg-primary text-primary-foreground" /><div><h3 className="text-base">{title}</h3><p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p></div></li>)}</ul>
        </div>
      </section>
      <section id="fragor" className="mx-auto max-w-4xl scroll-mt-6 space-y-3 px-4 py-10 sm:py-14">
        <h2 className="text-2xl tracking-tight">Vanliga frågor</h2>
        {[
        ["Behöver kunden ladda ner appen?", "Nej. Kunden får en SMS-länk och godkänner på en webbsida. Inget konto behövs. Hantverkaren arbetar i appen."],
        ["Använder ni BankID?", "Nej. Kunden godkänner via en personlig länk i SMS. Avtalsversion och tidpunkt sparas tillsammans. Det dokumenterar överenskommelsen men är inte samma identitetskontroll som en e-legitimation."],
        ["Måste jobbet ha fast pris?", "Nej. Välj fast pris eller löpande räkning med avtalat timpris och materialvillkor. Vid löpande räkning fyller du i totalt antal timmar och materialsumma när underlaget ska tas fram. Foton på kvitton eller inköpsunderlag kan bifogas."],
        ["Skickas fakturan från Entreprenadkoll?", "Nej. Planen är ett färdigt fakturaunderlag eller fakturautkast till Fortnox, Bokio m.fl. Fakturering och bokföring sker där. Du ska också kunna ladda ner underlaget eller mejla det till bokföraren. Kopplingarna är inte aktiva i utkastet."],
        ["Kan jag prata in jobbet eller arbeta utan täckning?", "Det är planerat. Prata in beskrivningen och granska texten innan den skickas. Utan täckning sparas ett utkast, men kunden kan få SMS först när uppkopplingen är tillbaka. Det är inte anslutet i detta exempel."],
        ["Hur fungerar uppgifterna för ROT?", "Kunden kompletterar personnummer och bostadsuppgifter på en separat sida. För en villa behövs fastighetsbeteckning; för bostadsrätt behövs föreningens organisationsnummer och lägenhetsnummer. ROT ska kunna fördelas på två personer. Rätt till ROT behöver kontrolleras separat."],
        ["Vad händer när kunden vill ändra avtalet?", "Ett svar med frågor eller ändringar ska granskas, inte automatiskt räknas som ett godkännande. Ni kommer överens om ändringen och skickar en ny version."],
        ["Kan jag börja använda tjänsten nu?", "Inte ännu. Detta är ett klickbart utkast. SMS, sparade avtal, abonnemang och den riktiga appen är inte anslutna. Du kan testa exemplet utan att lämna personuppgifter."],
      ].map(([q, a]) => <details key={q} className="rounded-xl border border-border bg-card p-4"><summary className="cursor-pointer font-semibold">{q}</summary><p className="mt-2 leading-relaxed text-muted-foreground">{a}</p></details>)}
      </section>
      <section className="border-y border-border bg-surface"><div className="mx-auto flex max-w-5xl flex-col items-start justify-between gap-5 px-4 py-10 sm:flex-row sm:items-center"><div><h2 className="text-2xl tracking-tight">Nästa extrajobb? Skriv upp det direkt.</h2><p className="mt-2 text-muted-foreground">Se hur avtal, kundens klartecken och fakturaunderlag hänger ihop.</p></div><button className="ha-primary shrink-0" onClick={openDemo}>Se hela flödet <ArrowRight size={18} /></button></div></section>
    </main>
    <DraftFooter />
    <DraftMobileBar openDemo={openDemo} />
    <Demo key={demoKey} open={demoOpen} onOpenChange={setDemoOpen} />
  </div>;
}
