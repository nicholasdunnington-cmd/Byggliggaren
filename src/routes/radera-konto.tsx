import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { MarketingHeader } from '@/components/MarketingHeader';
import { MarketingFooter } from '@/components/MarketingFooter';
import { AppLegalBar } from '@/components/AppLegalBar';
import { Button } from '@/components/ui/button';
import { getSiteBrand } from '@/lib/site-brand';
import { useAppMode } from '@/lib/app-mode';

export const Route = createFileRoute('/radera-konto')({
  beforeLoad: () => { if (getSiteBrand() !== 'byggliggaren') throw notFound(); },
  head: () => ({
    meta: [
      { title: 'Radera konto och personuppgifter – Byggliggaren' },
      { name: 'description', content: 'Så begär du radering av ditt Byggliggaren-konto hos Valverick AB och vilka uppgifter som behöver sparas enligt lag.' },
      { property: 'og:title', content: 'Radera konto – Byggliggaren' },
      { property: 'og:description', content: 'Begär kontoradering i appen eller via e-post. Personalliggarens lagstadgade historik bevaras.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
    links: [{ rel: 'canonical', href: 'https://byggliggaren.com/radera-konto' }],
  }),
  component: AccountDeletionPage,
});

function AccountDeletionPage() {
  const app = useAppMode();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppLegalBar />
      <div className="legal-web-header"><MarketingHeader /></div>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="text-3xl font-semibold">Radera ditt Byggliggaren-konto</h1>
        <p className="mt-4 text-muted-foreground">Byggliggaren tillhandahålls av Valverick AB. Du kan begära att ditt konto och tillhörande personuppgifter raderas utan att installera eller logga in i appen.</p>
        <section className="mt-8 border-t border-border pt-6">
          <h2 className="text-xl font-semibold">Begär radering via e-post</h2>
          <p className="mt-3 text-muted-foreground">Skriv till info@byggliggaren.com från adressen som hör till kontot och ange att du vill radera ditt Byggliggaren-konto. Skicka aldrig lösenord eller personnummer. Vi kontrollerar att begäran kommer från rätt person och återkommer med besked, normalt inom en månad.</p>
          <Button asChild className="mt-4"><a href="mailto:info@byggliggaren.com?subject=Beg%C3%A4ran%20om%20radering%20av%20Byggliggaren-konto">Begär kontoradering</a></Button>
        </section>
        <section className="mt-8 border-t border-border pt-6">
          <h2 className="text-xl font-semibold">Radera i appen eller på webben</h2>
          <p className="mt-3 text-muted-foreground">Logga in och öppna Mitt konto → Radera konto. Där visas om kontot kan raderas direkt. Bekräfta raderingen för att ta bort kontot permanent.</p>
          <Link to="/konto" className="mt-3 inline-block text-primary underline underline-offset-2">Öppna Mitt konto</Link>
        </section>
        <section className="mt-8 border-t border-border pt-6">
          <h2 className="text-xl font-semibold">Vad tas bort och vad sparas?</h2>
          <p className="mt-3 text-muted-foreground">När kontot raderas tas inloggning, kontonamn, e-postadress och kontots projektbehörigheter bort. Du förlorar åtkomsten till tjänsten.</p>
          <p className="mt-3 text-muted-foreground">In- och utcheckningar och de identitetsuppgifter som hör till personalliggaren påverkas inte av kontoradering. De hör till arbetsgivarens eller byggherrens projekt och behöver sparas enligt lag, normalt två år efter utgången av det kalenderår då verksamheten avslutades. Bokföringsunderlag kan behöva sparas i sju år.</p>
          <p className="mt-3 text-muted-foreground">Konton som äger projekt kan inte raderas direkt medan de äger projekten. Kontakta oss så hjälper vi dig att hantera begäran utan att radera lagstadgad historik. Ett avslutat abonnemang är inte samma sak som ett raderat konto.</p>
          <Link to="/gdpr" className="mt-3 inline-block text-primary underline underline-offset-2">Läs integritetspolicyn</Link>
        </section>
      </main>
      {!app.native && <MarketingFooter />}
    </div>
  );
}