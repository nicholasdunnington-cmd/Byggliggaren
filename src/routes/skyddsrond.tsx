import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { MarketingHeader } from '@/components/MarketingHeader';
import { MarketingFooter } from '@/components/MarketingFooter';
import { MarketingCheck } from '@/components/MarketingCheck';
import { StickyMobileCta } from '@/components/StickyMobileCta';
import { QuickStartSignup } from '@/components/QuickStartSignup';
import { getSiteBrand } from '@/lib/site-brand';
import { CONSTRUCTION_ADDON_NAME, CONSTRUCTION_ADDON_NET } from '@/lib/construction-addon';
import { DEFAULT_ITEMS, SAFETY_ROUND_DISCLAIMER, SAFETY_ROUND_LEGAL_TEXT, groupItems } from '@/lib/safety-round';
import renovationImage from '@/assets/fastighetsbolag-renovering.jpg';

const URL='https://byggliggaren.com/skyddsrond';
const TITLE='Digital skyddsrond för bygg – checklista och protokoll | Byggliggaren';
const DESCRIPTION=`Digital skyddsrond i mobilen: checklista för byggarbetsplatsen, avvikelser med foto, ansvarig och datum samt godkänt PDF-protokoll. Ingår i det valfria tillägget ${CONSTRUCTION_ADDON_NAME}, ${CONSTRUCTION_ADDON_NET} kr/mån exkl. moms.`;
const areas=groupItems(DEFAULT_ITEMS);
const benefits=[
  ['Checklista i mobilen',`${DEFAULT_ITEMS.length} punkter i ${areas.length} områden att bocka av medan ni går runt: OK, avvikelse eller ej aktuellt. Allt sparas medan du går.`],
  ['Anpassa per projekt','Dölj punkter som inte gäller bygget och lägg till egna. Ändringen gäller projektets kommande ronder.'],
  ['Avvikelser med foto och ansvarig','Beskriv bristen, ta en bild och ange åtgärd, ansvarig och sista datum. Öppna avvikelser följer med till nästa rond tills de bockas av som åtgärdade.'],
  ['Deltagare föreslås','BAS-U, skyddsombud och deltagare föreslås från projektets personer och förra ronden, så att ingen behöver skriva in namnen igen.'],
  ['Godkänt PDF-protokoll','När checklistan är genomgången godkänns protokollet med namn och tidpunkt. PDF:en visar projekt, ansvarig, deltagare, resultat och avvikelser.'],
  ['Förs in i Entreprenaddagboken','Det godkända protokollet syns automatiskt i Entreprenaddagboken den dag ronden gicks och följer med i dagsrapportens PDF.'],
  ['Påminnelse till BAS-U och skyddsombud','Välj intervall, veckodag och tid under Inställningar. Påminnelsen går ut som mejl och notis i appen, och är avstängd tills ni själva slår på den.'],
] as const;

export const Route=createFileRoute('/skyddsrond')({loader:()=>{if(getSiteBrand()!=='byggliggaren')throw notFound();},head:()=>({meta:[{title:TITLE},{name:'description',content:DESCRIPTION},{property:'og:title',content:TITLE},{property:'og:description',content:DESCRIPTION},{property:'og:type',content:'website'},{property:'og:url',content:URL},{name:'twitter:card',content:'summary'}],links:[{rel:'canonical',href:URL}],scripts:[{type:'application/ld+json',children:JSON.stringify({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Byggliggaren',item:'https://byggliggaren.com/'},{'@type':'ListItem',position:2,name:'Digital skyddsrond',item:URL}]})}]}),component:SafetyRoundMarketing});

function SafetyRoundMarketing(){return <div className="property-company-page min-h-screen bg-background pb-24 md:pb-0"><MarketingHeader/><main>
  <section className="relative h-[280px] overflow-hidden sm:h-[440px]"><img src={renovationImage} width={1536} height={1024} fetchPriority="high" alt="Byggarbete på ett flerbostadshus med ställningar" className="absolute inset-0 h-full w-full object-cover"/><div className="absolute inset-x-0 bottom-0 bg-property-hero-backdrop text-property-hero-foreground"><div className="mx-auto max-w-6xl px-5 py-6"><p className="text-sm">Valfritt tillägg · {CONSTRUCTION_ADDON_NAME}</p><h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Digital skyddsrond för byggprojekt</h1><p className="mt-3 max-w-2xl">Gå ronden med mobilen, fotografera brister och få ett godkänt protokoll direkt.</p></div></div></section>
  <section className="mx-auto max-w-6xl px-5 py-9"><h2 className="text-2xl font-semibold">Skyddsrond med checklista och protokoll</h2><p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">Skyddsronden finns i samma projekt som personalliggaren och Entreprenaddagboken. Starta ronden, bocka av punkterna och godkänn protokollet på plats, utan papper att renskriva efteråt.</p><ul className="mt-8 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">{benefits.map(([title,text])=><li key={title} className="flex items-start gap-3"><MarketingCheck size="md"/><div><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p></div></li>)}</ul></section>
  <section className="border-y border-border bg-muted"><div className="mx-auto max-w-6xl px-5 py-9"><h2 className="text-2xl font-semibold">Vad ingår i checklistan?</h2><p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">Grundchecklistan utgår från de områden där olyckor på byggarbetsplatser är vanligast.</p><ul className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">{areas.map(group=><li key={group.category}><h3 className="font-semibold">{group.category}</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{group.items.map(i=>i.label).join(' · ')}</p></li>)}</ul></div></section>
  <section className="mx-auto max-w-6xl px-5 py-9"><h2 className="text-2xl font-semibold">Vilka regler gäller för skyddsrond?</h2><p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">{SAFETY_ROUND_LEGAL_TEXT}</p><p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{SAFETY_ROUND_DISCLAIMER}</p></section>
  <section className="border-t border-border"><div className="mx-auto max-w-6xl px-5 py-9"><h2 className="text-2xl font-semibold">Vad kostar digital skyddsrond?</h2><p className="mt-3 max-w-3xl leading-relaxed">Skyddsronden ingår i det valfria tillägget {CONSTRUCTION_ADDON_NAME}, <strong>{CONSTRUCTION_ADDON_NET} kr/mån per projekt exkl. moms</strong>, tillsammans med arbetsmiljöplan, dokument och entreprenaddagbok. Personalliggaren kostar separat 299 kr/mån exkl. moms.</p><div className="mt-6 hidden max-w-xl md:block"><QuickStartSignup brand="byggliggaren" compact/></div><p className="mt-5 text-sm"><Link to="/entreprenaddagbok" className="text-primary underline underline-offset-2">Digital entreprenaddagbok</Link> · <Link to="/personalliggare-bygg" className="text-primary underline underline-offset-2">Personalliggare för bygg</Link> · <Link to="/funktion" className="text-primary underline underline-offset-2">Så fungerar Byggliggaren</Link></p></div></section>
  </main><MarketingFooter/><StickyMobileCta/></div>;}
