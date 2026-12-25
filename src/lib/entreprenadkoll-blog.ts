/** A small fixed editorial set, not an automatically growing collection. */
export const EK_BLOG_POSTS = [
  {
    slug: "app-for-hantverkare-offert-rot-ata",
    title: "En smidig app för den lilla hantverkaren – från offert till fakturaunderlag",
    excerpt: "Entreprenadkoll samlar offerter, kundens klartecken, ÄTA, foton och ROT-underlag på samma jobb. Mindre dubbelarbete och bättre koll på vad som ska faktureras för dig som driver en liten hantverksfirma.",
    date: "2026-12-25",
    sections: [
      { title: "Mer tid för jobbet, mindre tid för administration", text: "Entreprenadkoll är en app och webbtjänst för den lilla hantverkaren, särskilt firmor med en till tre personer. Du beskriver arbetet, sätter priset och skickar en offertlänk till kunden. Kundens klartecken, ändringar, foton och fakturaunderlag samlas på samma jobb. Nyttan är konkret: du behöver inte skriva om samma uppgifter i varje steg och får lättare att följa vad kunden har godkänt. Det kan frigöra tid och minska administrativt dubbelarbete, men hur mycket du sparar beror på dina jobb och arbetssätt." },
      { title: "Skapa en offert direkt i mobilen", text: "Nytt jobb är uppdelat i Kund, Jobb och Pris, med Granska som sista steg. Du kan gå tillbaka och ändra innan du skickar. Adressförslag hjälper dig att fylla i gata, nummer, postnummer och ort. När du väljer ditt företag i namnsökningen fylls organisationsnumret i för bolag; ett personnummer för enskild firma sparas inte som organisationsnummer. Företagsuppgifter och logotyp kan sparas för kommande jobb. Du kan också tala in arbetsbeskrivningen i stället för att skriva allt. Läs alltid igenom texten och kontrollera särskilt siffror, mått och enheter." },
      { title: "Fast pris eller löpande räkning – med tydliga belopp", text: "Vid fast pris anger du arbete och material var för sig. En frivillig extra post, exempelvis resa eller bortforsling, ingår i totalen utan att räknas som ROT-grundande arbete. Du ser summeringen inklusive och exklusive moms. En enkel timkalkyl hjälper dig att räkna på arbetspriset utan att kunden behöver se din interna kalkyl. Vid löpande räkning anger du timpris och avtalat materialpåslag. Det gör prisformen och vad beloppen bygger på tydligare för både dig och kunden." },
      { title: "En offert med stöd av Hantverkarformuläret 17", text: "Entreprenadkolls egen offert-PDF utgår från Hantverkarformuläret 17:s struktur för parter, omfattning, pris, tider och ändringar. Den har tydliga köpare och säljare, offertnummer, datum, giltighetstid och plats för din logotyp och kontaktuppgifter. Betalningsvillkor följer med, och du kan lägga till egna villkor, garanti och ansvarsförsäkring när det är relevant. Hantverkarformuläret 17 är avsett för reparations-, ombyggnads- och tillbyggnadsentreprenader där en enskild konsument är beställare. Originalet nås via Konsumentverket, inte som en egen bilaga från tjänsten. Detta är dokumentationsstöd, inte ett myndighetsgodkännande eller en garanti för att avtalet passar varje uppdrag; standardtexterna behöver juridisk granskning.", source: "form" },
      { title: "Kunden läser och godkänner utan eget konto", text: "Du skickar den personliga offertlänken från ditt eget SMS- eller mejlprogram. Kunden öppnar länken, läser omfattning och pris och kan godkänna utan att installera appen eller skapa ett konto. Tidpunkten för godkännandet sparas. Du får mejl när kunden ger klartecken. Om kunden har lämnat en e-postadress får kunden också en offertbekräftelse. Det gör det lättare att gå tillbaka till samma överenskommelse i stället för att leta efter besked i flera meddelandetrådar." },
      { title: "ROT-uppgifter från kunden – inte i ett vanligt SMS", text: "Du väljer Ja eller Nej till ROT för varje jobb. Vid ROT kan kunden lämna personnummer och bostadsuppgifter via sin personliga webblänk; du kan också komplettera uppgifterna i jobbet. Personnumret hämtas alltså inte automatiskt ur ett register. För hus anges fastighetsbeteckning, och för lägenhet anges bostadsrättsuppgifter. Automatisk hämtning av fastighetsbeteckning från Lantmäteriet är inte ansluten ännu: uppgiften behöver fyllas i och kontrolleras. Kunden ser ett preliminärt belopp efter ROT i offerten. Arbete hålls isär från material och övriga kostnader, och du kontrollerar rätten till avdrag och aktuella regler hos Skatteverket före fakturering.", source: "rot" },
      { title: "ÄTA med eget pris, foton och klartecken", text: "När jobbet ändras lägger du till en ändring eller ett tillägg på det befintliga jobbet. Beskriv vad som tillkommer, ange prisform och bifoga foton när de hjälper kunden att förstå arbetet. Tillägget får en egen kundlänk och ett eget godkännande. Godkända tillägg följer med i fakturaunderlaget. Det kan minska risken att överenskomna extraarbeten glöms bort när du sammanställer vad som ska faktureras. Stäm av med kunden innan du utför planerade tillägg och bedöm reglerna för det aktuella konsumentarbetet.", source: "changes" },
      { title: "Foton, timmar och kvitton stannar på jobbet", text: "Du kan spara foton från arbetet och samla arbetade timmar, materialkostnader och kvittofoton till underlaget. Vid löpande räkning använder du en enkel sammanställning av timmar och kostnader, inte en lång artikelkalkyl. Grundavtalet och de godkända tilläggen ligger kvar tillsammans. När jobbet är klart blir det lättare att stämma av omfattning och belopp utan att återskapa allt från minnet." },
      { title: "Fakturaunderlag utan att skriva om allt", text: "Du tar fram ett PDF-underlag med godkända avtal och tillägg, timmar, material, ROT-uppgifter och kvittofoton. Det finns också filexport för fortsatt hantering i bokföringsprogram. Fakturan skapar och skickar du i ditt vanliga bokföringsprogram – Entreprenadkoll är inte ett faktureringssystem och ansöker inte om ROT åt dig. I jobblistan kan du följa Offerter, Pågår och Att fakturera och markera fakturerade och betalda jobb. Det ger en enkel överblick över vad som väntar på nästa steg." },
      { title: "Hur kan appen spara tid och pengar?", text: "Tidsvinsten ligger framför allt i att företagsuppgifter återanvänds, att kunden granskar samma offert som du och att godkända tillägg följer med till fakturaunderlaget. Den ekonomiska nyttan kan vara mindre administration och bättre uppföljning av överenskomna arbeten – inte ett löfte om en viss besparing eller garanterad betalning. Entreprenadkoll kostar 329 kr per månad exklusive moms per personlig användare och har 30 dagars gratis provperiod utan kort. Prova på ett riktigt mindre jobb och jämför tiden du lägger på offert, kundbesked och underlag med ditt nuvarande arbetssätt." },
      { title: "Kom igång med ett jobb", text: "Börja med dina företagsuppgifter, skapa ett jobb och granska offerten innan du skickar kundlänken. Fortsätt sedan med tillägg och fakturaunderlag på samma jobb. Appen används i mobilen och uppgifterna kan även hanteras på webben; abonnemanget hanteras på webben. På Entreprenadkolls startsida finns appens butikslänkar och en egen användarhandbok. Vill du fördjupa dig finns här också guider om hantverkaravtal, ÄTA och fakturaunderlag med ROT." },
    ],
  },
  {
    slug: "hantverkaravtal-omfattning-och-pris",
    title: "Hantverkaravtal: skriv ner omfattning och pris före start",
    excerpt: "En praktisk genomgång för små hantverksjobb: parter, vad som ingår, prisform, tider och hur ni hanterar ändringar.",
    date: "2026-12-21",
    sections: [
      { title: "Börja med vad ni faktiskt har kommit överens om", text: "Ett skriftligt avtal gör det lättare för både hantverkaren och kunden att gå tillbaka till samma uppgifter. Konsumentverket rekommenderar att pris, vad som ska göras och när arbetet ska vara klart finns i skrift. När beställaren är en privatperson gäller konsumenttjänstlagen för de hantverkstjänster som omfattas av lagen. Företagskunder och föreningar behöver bedömas separat.", source: "consumer" },
      { title: "Beskriv omfattningen så att kunden kan granska den", text: "Skriv vilka moment som ingår, vilket material ni har valt och om något uttryckligen ligger utanför uppdraget. Ange vem som ordnar material eller förberedelser när det är relevant. En beskrivning som 'måla väggarna i två sovrum, inklusive förarbete' går lättare att diskutera än enbart 'målning'. Exemplet behöver anpassas till det arbete ni faktiskt ska utföra.", source: "form" },
      { title: "Skilj mellan fast pris och löpande räkning", text: "Vid fast pris anger ni priset för den överenskomna omfattningen. Vid löpande räkning behöver ni förtydliga hur arbetstid och material debiteras, exempelvis timpris och avtalat materialpåslag. Skriv tydligt om beloppen är inklusive moms. Hantera ändringar separat så att kunden kan se vad som hör till ursprungsjobbet och vad som har tillkommit." },
      { title: "Tider och ändringar hör också till överenskommelsen", text: "Om ni har avtalat om en startdag eller när arbetet ska vara klart, skriv ner det. Beskriv hur ni ska stämma av ändringar i omfattning, pris och tid. Hantverkarformuläret 17 är avsett för anbud och avtal vid reparations-, ombyggnads- och tillbyggnadsentreprenader där en enskild konsument är beställare. Läs det hos Konsumentverket och bedöm om det passar uppdraget.", source: "form" },
      { title: "Så används Entreprenadkoll", text: "I Entreprenadkoll fyller du i kund, jobb och pris och granskar uppgifterna innan du skickar en personlig kundlänk från ditt SMS- eller mejlprogram. Kunden kan läsa och godkänna utan eget konto. Du kan också visa din egen offert som PDF. Hantverkarformuläret 17 nås genom en extern länk till Konsumentverket; original-PDF:en bifogas inte av tjänsten. Dokumentationen ersätter inte hantverkarens ansvar för arbetet eller en juridisk bedömning av avtalet." },
    ],
  },
  {
    slug: "ata-arbeten-dokumentera-tillagg",
    title: "ÄTA-arbeten: dokumentera ändringar och tillägg",
    excerpt: "Så skiljer du ett tillägg från grundjobbet och gör omfattning, pris och kundens besked tydliga före utförandet.",
    date: "2026-12-21",
    sections: [
      { title: "Utgå från grundavtalet", text: "När kunden vill ändra jobbet eller lägga till ett arbetsmoment, börja med att kontrollera vad som redan ingår. Ett extra uttag, ett annat materialval eller målning av ytterligare ett rum kan påverka både kostnad och tid. Beskriv avvikelsen från grundavtalet i stället för att skriva om allt som redan är överenskommet." },
      { title: "Gör tillägget begripligt för kunden", text: "Skriv vad som ska ändras eller läggas till, vad det kostar eller hur det ska beräknas och om det påverkar när jobbet blir klart. Om ett moment utgår behöver även den ekonomiska effekten hanteras i överenskommelsen. Håll isär ett fast pris och en uppskattning så att kunden förstår vilken prisuppgift som lämnas." },
      { title: "Be om besked innan du utför tillägget", text: "Stäm av med kunden och dokumentera beskedet innan du börjar med ett planerat tillägg. Detta är en praktisk rutin, inte en beskrivning av alla juridiska undantag. Vid konsumentarbeten finns särskilda regler för tilläggsarbeten. Konsumentverket har en särskild blankett för ändringar och tilläggsarbeten som komplement till Hantverkarformuläret 17.", source: "changes" },
      { title: "Ett exempel på ett avgränsat tillägg", text: "Exempel: grundjobbet omfattar målning av två rum och kunden vill även måla hallen. Beskriv hallens ytor och förarbete, ange den nya prisuppgiften och stäm av eventuella extra dagar. Det är ett fiktivt exempel, inte ett färdigt avtalsvillkor. Kundens frågor eller önskemål om ändringar ska följas upp, inte behandlas som ett klartecken." },
      { title: "Så används Entreprenadkoll", text: "Du lägger ett tillägg på det befintliga jobbet och anger beskrivning och prisform. Tillägget får en egen kundlänk och ett eget godkännande. På så sätt hålls grundavtalet och tilläggen samlade på samma jobb. Godkända tillägg följer med i fakturaunderlaget. Ett sparat godkännande är dokumentation av kundens besked, inte en garanti för att alla avtals- eller konsumenträttsliga krav är uppfyllda." },
    ],
  },
  {
    slug: "fakturaunderlag-hantverkare-rot",
    title: "Fakturaunderlag för hantverkare: arbete, material och ROT",
    excerpt: "Samla det kunden godkänt, arbetade timmar, material och ROT-uppgifter innan du skapar fakturan i ditt bokföringsprogram.",
    date: "2026-12-21",
    sections: [
      { title: "Underlaget är inte fakturan", text: "Fakturaunderlaget är din sammanställning inför fakturering. Stäm av kund och jobb, grundavtal, godkända tillägg och de belopp som ska debiteras. Det hjälper den som skapar fakturan att förstå vad summan bygger på. I Entreprenadkoll tar du fram underlaget; själva fakturan utfärdar du i ditt vanliga bokföringsprogram." },
      { title: "Kontrollera prisformen och det faktiskt utförda arbetet", text: "Vid fast pris behöver du stämma av den avtalade omfattningen och eventuella godkända tillägg. Vid löpande räkning kontrollerar du arbetade timmar, timpris, materialkostnad och det materialpåslag ni avtalat om. Kvittofoton eller inköpsunderlag ger stöd när materialkostnaden granskas. Kontrollera att beloppen och momsangivelserna är tydliga innan underlaget går vidare." },
      { title: "Håll arbetskostnad och material åtskilda vid ROT", text: "Enligt Skatteverket är det bara arbetskostnaden som kan ge rätt till ROT-avdrag; material och resor ger inte rätt till avdrag. Som utförare ansöker du åt kunden när arbetet har utförts och betalats. Villkor gäller för både köpare, utförare, bostad och arbete. Kontrollera alltid aktuella regler hos Skatteverket – ett beräknat belopp i ett underlag är ingen garanti för avdrag.", source: "rot" },
      { title: "Stäm av kundens uppgifter", text: "ROT-underlaget behöver kopplas till rätt person och bostad. I Entreprenadkoll kan kundens personnummer och fastighets- eller bostadsrättsuppgifter kompletteras på kundens webbsida eller i jobbet. Lämna inte personnummer i ett vanligt SMS. Om ROT ska fördelas på två personer behöver uppgifterna och fördelningen kontrolleras för båda." },
      { title: "Så används Entreprenadkoll", text: "På jobbet samlar du grundavtal och godkända tillägg tillsammans med totala timmar, material, kvittofoton och ROT-uppgifter. Fakturaunderlaget kan visas och laddas ner som PDF för fortsatt arbete med fakturan. Granska underlaget före användning. Entreprenadkoll skickar inte en kundfaktura och ansöker inte om ROT-avdrag åt dig." },
    ],
  },
] as const;

export const EK_BLOG_SOURCES = {
  consumer: { label: "Konsumentverket: anlita hantverkare", url: "https://www.konsumentverket.se/varor-och-tjanster/anlita-hantverkare/" },
  form: { label: "Konsumentverket: Hantverkarformuläret 17 och ifyllnadshjälp", url: "https://publikationer.konsumentverket.se/produkter-och-tjanster/boende-och-hantverkstjanster/bo-2017-03-hantverkarformularet-17" },
  changes: { label: "Konsumentverket: ändringar och tilläggsarbeten", url: "https://publikationer.konsumentverket.se/produkter-och-tjanster/boende-och-hantverkstjanster/andringar-och-tillaggsarbeten" },
  rot: { label: "Skatteverket: så fungerar ROT-avdraget för företag", url: "https://www.skatteverket.se/foretag/skatterochavdrag/rotochrut/safungerarrotavdraget.4.2ef18e6a125660db8b080002709.html" },
} as const;

export type EkBlogPost = (typeof EK_BLOG_POSTS)[number];

export function ekBlogDate(date: string) {
  return new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Stockholm" }).format(new Date(`${date}T12:00:00Z`));
}

export function getEkBlogPost(slug: string) {
  return EK_BLOG_POSTS.find(post => post.slug === slug);
}

export function ekBlogHead(post?: EkBlogPost) {
  const title = post ? `${post.title} | Entreprenadkoll` : "Blogg för hantverkare – avtal, ÄTA och fakturaunderlag | Entreprenadkoll";
  const description = post?.excerpt ?? "Sakliga guider för små hantverksfirmor om avtal, ändringar och tillägg, fakturaunderlag och ROT. Med källor från Konsumentverket och Skatteverket.";
  const url = `https://entreprenadkoll.se/blogg${post ? `/${post.slug}` : ""}`;
  return {
    meta: [
      { title }, { name: "description", content: description },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: title }, { property: "og:description", content: description },
      { property: "og:type", content: post ? "article" : "website" }, { property: "og:url", content: url },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({
      "@context": "https://schema.org", "@type": post ? "BlogPosting" : "Blog",
      name: title, ...(post ? { headline: post.title, datePublished: post.date, author: { "@type": "Organization", name: "Entreprenadkoll" } } : {}),
      description, url, inLanguage: "sv-SE", publisher: { "@type": "Organization", name: "Entreprenadkoll" },
    }) }],
  };
}