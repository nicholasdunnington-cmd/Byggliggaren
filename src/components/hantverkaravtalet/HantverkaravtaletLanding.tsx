import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, CheckCheck, ChevronRight, FileText, Hammer, MessageSquare, Mic, Plus, Smartphone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const features = [
  { icon: FileText, number: "01", title: "Börja med ett tydligt avtal.", text: "Skriv vad som ska göras, vad det kostar och när. Kunden får hela avtalet innan jobbet börjar." },
  { icon: Plus, number: "02", title: "Skriv upp extrajobbet direkt.", text: "En extra vägg? Ett nytt önskemål? Lägg till en ÄTA på samma jobb och be om godkännande innan du kör." },
  { icon: CheckCheck, number: "03", title: "Samla det du ska fakturera.", text: "Grundavtal, godkända tillägg och uppgifter för ROT. Ett samlat underlag när jobbet är klart." },
];

function Wordmark() {
  return <span className="ha-wordmark"><svg className="ha-mark" viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M7 7h12v24h22v10H7V7Z" fill="currentColor" /><path d="m23 19 7 7L43 9" stroke="var(--primary)" strokeWidth="7" strokeLinejoin="miter" /><path d="M10 14h5M10 21h5M10 28h5" stroke="var(--ha-ink)" strokeWidth="2" /></svg><span>hantverkaravtalet<span className="text-primary">.</span><span className="ha-wordmark-sub">DITT JOBB. KUNDENS KLARTECKEN.</span></span></span>;
}

function JobPreview({ onOpen }: { onOpen: () => void }) {
  return <div className="ha-preview-wrap">
    <div className="ha-theme ha-phone">
      <div className="ha-phone-top"><span>09:41</span><span className="tracking-[.16em]">••• ▰</span></div>
      <div className="ha-phone-heading"><span className="ha-phone-brand">hantverkaravtalet<span className="text-primary">.</span></span><span className="ha-avatar">JL</span></div>
      <p className="ha-eyebrow mt-7">DITT ARBETSVERKTYG</p>
      <h2 className="mt-1 text-[28px] font-semibold tracking-tight">Mina jobb</h2>
      <button onClick={onOpen} className="ha-primary mt-5 w-full"><Mic size={18} /> Prata in ett nytt jobb</button>
      <div className="ha-job mt-6"><span className="ha-status"><Check size={12} /> Godkänt via SMS · 08:14</span><h3 className="mt-4 text-lg font-semibold">Badrum i Nacka</h3><p className="mt-1 text-sm text-muted-foreground">Renovering · Arbete och material</p><div className="ha-job-total"><span>Avtal + 1 tillägg</span><strong>68 500 kr</strong></div><button className="ha-job-link" onClick={onOpen}>Öppna jobbet <ChevronRight size={17} /></button></div>
      <div className="ha-job mt-3"><span className="ha-status ha-status-pending">Inväntar kundens svar</span><h3 className="mt-4 font-semibold">Altan i Älta</h3><p className="mt-1 text-sm text-muted-foreground">Tillägg: trappa mot trädgården</p></div>
      <div className="ha-phone-nav"><span className="text-foreground"><Hammer size={18} />Mina jobb</span><span><FileText size={18} />Underlag</span><span><Smartphone size={18} />Mitt konto</span></div>
      <div className="ha-home-indicator" />
    </div>
    <div className="ha-theme ha-sms-note"><span className="ha-sms-icon"><MessageSquare size={20} /></span><div><p className="font-semibold text-sm">”JA 024-1”</p><p className="mt-1 text-xs text-muted-foreground">Tillägget godkänt · 09:42</p></div><CheckCheck size={19} className="text-success" /></div>
    <span className="ha-preview-caption">EXEMPEL PÅ DEN KOMMANDE APPEN</span>
  </div>;
}

function Demo({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [step, setStep] = useState(0);
  const [job, setJob] = useState("Badrumsrenovering i Nacka");
  const titles = ["Skriv avtalet", "Kunden får ett SMS", "Komplettera för ROT", "Allt hör till samma jobb"];
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="ha-theme ha-demo max-h-[90dvh] overflow-y-auto" aria-describedby="ha-demo-description">
    <p className="ha-eyebrow">KLICKBART EXEMPEL · {step + 1} / 4</p>
    <DialogTitle className="text-2xl font-semibold tracking-tight">{titles[step]}</DialogTitle>
    <DialogDescription id="ha-demo-description">Förhandsvisning med exempeluppgifter. Inget sparas och inga SMS skickas.</DialogDescription>
    <div className="flex gap-2" aria-hidden="true">{titles.map((title, i) => <span key={title} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-border"}`} />)}</div>
    {step === 0 && <div className="space-y-4"><label className="ha-field">Vad ska göras?<input value={job} onChange={e => setJob(e.target.value)} /></label><div className="ha-demo-tip"><Mic size={20} /><p>Här planeras röstinmatning: prata in jobbet och granska texten innan du skickar.</p></div><div className="ha-demo-spec"><span>Kund</span><strong>Anna Andersson (exempel)</strong><span>Arbete inkl. moms</span><strong>45 000 kr</strong><span>Material inkl. moms</span><strong>20 000 kr</strong><span>Totalt före eventuellt ROT</span><strong>65 000 kr</strong></div><p className="text-sm text-muted-foreground">Omfattning, prisform, tidsplan och villkor följer med avtalet.</p></div>}
    {step === 1 && <div><div className="ha-sms-bubble"><p>Hej Anna! Exempelfirman har skickat ett avtal:</p><p className="my-4 font-semibold">{job || "Ditt jobb"}<br />65 000 kr inkl. moms, före eventuellt ROT.</p><p>Läs hela avtalet och villkoren via länken innan du svarar. Svara JA 024 för att godkänna just detta avtal.</p><span className="mt-4 block text-sm underline">[Länk till avtal #024]</span></div><p className="mt-4 text-sm text-muted-foreground">Ett svar med ändringar behöver granskas. Varje godkännande ska kopplas till rätt avtalsversion.</p></div>}
    {step === 2 && <div className="space-y-4"><p className="text-sm text-muted-foreground">Kunden kompletterar via en separat sida. Personnummer ska inte skrivas i ett vanligt SMS.</p><div className="ha-demo-spec"><span>Bostadstyp</span><strong>Villa</strong><span>Fastighetsbeteckning</span><strong>Nacka Exemplet 1:24</strong><span>Personnummer</span><strong>Fylls i av kunden</strong></div><p className="ha-demo-tip">För bostadsrätt behövs föreningens organisationsnummer och lägenhetsnummer. ROT förutsätter att villkoren är uppfyllda; det garanteras inte av appen.</p></div>}
    {step === 3 && <div className="space-y-3"><div className="ha-demo-summary"><FileText size={28} /><h3 className="font-semibold">{job || "Ditt jobb"}</h3><p className="text-sm text-muted-foreground">Grundavtal + godkända tillägg + ROT-underlag</p></div>{["Det avtal kunden fick läsa", "Svar och tidpunkt för godkännandet", "Varje tillägg med eget klartecken", "Sammanställning inför fakturering"].map(text => <p key={text} className="flex gap-3 text-sm"><Check size={17} className="shrink-0 text-success" />{text}</p>)}<p className="pt-3 text-sm text-muted-foreground">PDF och export är planerade funktioner, inte aktiva i detta utkast.</p></div>}
    <div className="mt-2 flex gap-3">{step > 0 && <button className="ha-secondary" onClick={() => setStep(step - 1)}>Tillbaka</button>}<button className="ha-primary flex-1" onClick={() => step < 3 ? setStep(step + 1) : onOpenChange(false)}>{step === 3 ? "Stäng exemplet" : "Nästa steg"}{step < 3 && <ArrowRight size={17} />}</button></div>
  </DialogContent></Dialog>;
}

export function HantverkaravtaletLanding() {
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoKey, setDemoKey] = useState(0);
  const openDemo = () => { setDemoKey(key => key + 1); setDemoOpen(true); };
  return <div className="ha-theme ha-landing">
    <div className="ha-draft-strip">FÖRHANDSVISNING <span>En ny tjänst från Valverick · inte lanserad ännu</span></div>
    <div className="ha-top">
    <header className="ha-header"><a href="#top" aria-label="Hantverkaravtalet, överst på sidan"><Wordmark /></a><nav aria-label="Sidans innehåll"><a href="#sa-funkar-det">Så funkar det</a><a href="#pris">Pris</a><a href="#fragor">Vanliga frågor</a></nav><button className="ha-header-cta" onClick={openDemo}>Se appen <ArrowUpRight size={16} /></button></header>
    <div id="top">
      <section className="ha-hero"><div className="ha-hero-copy"><p className="ha-eyebrow"><span className="ha-small-line" /> FRÅN FÖRSTA JOBBET TILL SISTA TILLÄGGET</p><h1>Gör jobbet.<br />Få betalt.<br /><span>Utan tjafs.</span></h1><p className="ha-lead">En extra golvbrunn. Några meter till. Skriv upp det direkt och få kundens klartecken via SMS – innan du fortsätter.</p><div className="ha-hero-actions"><button className="ha-primary" onClick={openDemo}>Testa ett exempel <ArrowRight size={19} /></button><a className="ha-text-link" href="#sa-funkar-det">Så fungerar det <ChevronRight size={17} /></a></div><p className="ha-hero-price"><strong>289 kr/mån</strong> exkl. moms <span>·</span> Planerad provperiod: 30 dagar</p><div className="ha-hero-checks"><span><Check size={15} /> Grundavtal & ÄTA</span><span><Check size={15} /> Klartecken via SMS</span><span><Check size={15} /> Underlag för ROT</span></div></div><JobPreview onOpen={openDemo} /></section>
    </div></div><main>
      <div className="ha-trade-bar"><p>FÖR DEN LILLA HANTVERKSFIRMAN</p><div><span>Snickeri</span><span>El & VVS</span><span>Måleri</span><span>Renovering</span></div></div>
      <section id="sa-funkar-det" className="ha-section"><div className="ha-section-heading"><p className="ha-eyebrow">FRÅN HANDSLAG TILL UNDERLAG</p><h2>Mindre att komma ihåg.<br />Mer att komma överens om.</h2><p>Du gör jobbet i appen. Kunden behöver bara sin telefon.</p></div><div className="ha-features">{features.map(({ icon: Icon, number, title, text }) => <article key={number}><div className="ha-feature-top"><Icon size={25} strokeWidth={1.6} /><span>{number}</span></div><h3>{title}</h3><p>{text}</p></article>)}</div></section>
      <section className="ha-customer-section"><div><p className="ha-eyebrow">ENKELT ÄVEN FÖR KUNDEN</p><h2>Inget nytt konto.<br />Ingen app att lära sig.</h2><p>Kunden får ett SMS, läser omfattning, pris och villkor och svarar för att godkänna. Behövs ROT-uppgifter fylls de i via en separat länk.</p><button className="ha-text-link" onClick={openDemo}>Se hela flödet <ArrowRight size={18} /></button></div><div className="ha-customer-card"><span className="ha-eyebrow">EXEMPEL · TILLÄGG #024-1</span><div className="ha-customer-title"><span className="ha-doc-icon"><Plus size={23} /></span><div><h3>En extra vägg i badrummet</h3><p>Badrum i Nacka</p></div></div><div className="ha-customer-total"><span>Arbete och material inkl. moms</span><strong>3 500 kr</strong></div><div className="ha-customer-reply"><MessageSquare size={18} /><span>Kundens svar: <strong>JA 024-1</strong></span><CheckCheck size={18} /></div><p className="text-xs text-muted-foreground mt-4">Sparas tillsammans med rätt tillägg och tidpunkten för svaret.</p></div></section>
      <section id="pris" className="ha-section ha-pricing"><div><p className="ha-eyebrow">ETT VERKTYG. ETT MÅNADSPRIS.</p><h2>För en liten firma.<br />Inte en hel kontorsavdelning.</h2><p>Arbeta med avtal och tillägg på plats i appen. Hantera företagets abonnemang och administration på webben.</p><p className="ha-pricing-note">Detta är det planerade erbjudandet. Köp och registrering öppnar vid lansering.</p></div><div className="ha-price-card"><span className="ha-eyebrow">HANTVERKARAVTALET</span><p className="ha-price"><strong>289</strong><span>kr / månad<br /><small>exkl. moms</small></span></p><div className="ha-price-rule" />{["Grundavtal och ÄTA på samma jobb", "Kundens godkännande via SMS", "ROT-uppgifter och fakturaunderlag", "Arbete i appen, administration på webben"].map(text => <p key={text} className="ha-price-feature"><Check size={17} />{text}</p>)}<button className="ha-primary mt-7 w-full" onClick={openDemo}>Prova flödet nu <ArrowRight size={18} /></button><p className="mt-4 text-center text-xs text-muted-foreground">Planerad gratis provperiod: 30 dagar</p></div></section>
      <section id="fragor" className="ha-section ha-faq"><div><p className="ha-eyebrow">BRA ATT VETA</p><h2>Raka svar.</h2></div><Accordion type="single" collapsible className="ha-faq-list">{[
        ["Behöver kunden ladda ner appen?", "Nej. Kunden läser avtalet via en länk och lämnar sitt svar via SMS. Hantverkaren arbetar i appen."],
        ["Använder ni BankID?", "Nej, tjänsten planeras för SMS-godkännande. Avtalsversion, meddelande och svar behöver sparas tillsammans. SMS identifierar inte kunden med samma säkerhet som en e-legitimation."],
        ["Hur fungerar uppgifterna för ROT?", "Kunden kompletterar personnummer och bostadsuppgifter på en separat sida. För en villa behövs fastighetsbeteckning; för bostadsrätt behövs föreningens organisationsnummer och lägenhetsnummer. Rätt till ROT behöver kontrolleras separat."],
        ["Vad händer när kunden vill ändra avtalet?", "Ett svar med frågor eller ändringar ska granskas, inte automatiskt räknas som ett godkännande. Ni kommer överens om ändringen och skickar en ny version."],
        ["Kan jag börja använda tjänsten nu?", "Inte ännu. Detta är ett klickbart utkast. SMS, sparade avtal, abonnemang och den riktiga appen är inte anslutna. Du kan testa exemplet utan att lämna personuppgifter."],
      ].map(([q, a]) => <AccordionItem value={q ?? ""} key={q}><AccordionTrigger className="text-base py-6">{q}</AccordionTrigger><AccordionContent className="text-base leading-relaxed text-muted-foreground">{a}</AccordionContent></AccordionItem>)}</Accordion></section>
      <section className="ha-bottom"><p className="ha-eyebrow">NÄSTA JOBB BÖRJAR MED ETT KLARTECKEN.</p><h2>Du tar verktygen.<br />Vi samlar överenskommelsen.</h2><button className="ha-primary" onClick={openDemo}>Se hur det fungerar <ArrowRight size={19} /></button></section>
    </main>
    <footer className="ha-footer"><Wordmark /><p>En del av Valverick AB<br /><span>Org.nr 559573-1869 · Stockholm</span></p><span className="ha-eyebrow">FRAMSIDA & APPEXEMPEL · UTKAST</span></footer>
    <Demo key={demoKey} open={demoOpen} onOpenChange={setDemoOpen} />
  </div>;
}